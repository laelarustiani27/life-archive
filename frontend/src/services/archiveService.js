import { STORAGE_BUCKET, isSupabaseConfigured, supabase } from '../lib/supabase';
import { createInitialDemoState } from '../data/demoData';
import { fileToDataUrl, optimizeImageFile, validateMediaFile } from '../utils/imageOptimizer';

const DEMO_STORAGE_KEY = 'life_archive_demo_store_v1';
const signedUrlCache = new Map();

function loadDemoStore() {
  try {
    const raw = localStorage.getItem(DEMO_STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // Fallback to initial state
  }
  const initial = createInitialDemoState();
  saveDemoStore(initial);
  return initial;
}

function saveDemoStore(data) {
  try {
    localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota warning in private/demo preview
  }
}

export function resetDemoStore() {
  const initial = createInitialDemoState();
  saveDemoStore(initial);
  return initial;
}

async function getSignedStorageUrl(path) {
  if (!path) return null;
  if (path.startsWith('data:') || path.startsWith('blob:') || path.startsWith('http')) {
    return path;
  }
  if (!supabase) return null;

  const cached = signedUrlCache.get(path);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.url;
  }

  const { data, error } = await supabase.storage
    .from(STORAGE_BUCKET)
    .createSignedUrl(path, 3600);

  if (error || !data?.signedUrl) return null;

  signedUrlCache.set(path, {
    url: data.signedUrl,
    expiresAt: Date.now() + 50 * 60 * 1000,
  });
  return data.signedUrl;
}

async function uploadPrivateFile(userId, folder, file, kind) {
  validateMediaFile(file, kind);
  const processedFile = kind === 'image' ? await optimizeImageFile(file) : file;

  if (!supabase || !isSupabaseConfigured || !userId || userId === 'demo-user') {
    const dataUrl = await fileToDataUrl(processedFile);
    return {
      path: dataUrl,
      url: dataUrl,
      mimeType: processedFile.type,
      fileSize: processedFile.size,
    };
  }

  const safeName = processedFile.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const storagePath = `${userId}/${folder}/${crypto.randomUUID()}-${safeName}`;

  const { error } = await supabase.storage
    .from(STORAGE_BUCKET)
    .upload(storagePath, processedFile, {
      contentType: processedFile.type,
      upsert: false,
    });

  if (error) throw error;
  const signedUrl = await getSignedStorageUrl(storagePath);

  return {
    path: storagePath,
    url: signedUrl,
    mimeType: processedFile.type,
    fileSize: processedFile.size,
  };
}

async function removeStoragePaths(paths) {
  if (!supabase || !paths?.length) return;
  const cleanPaths = paths.filter((p) => p && !p.startsWith('data:') && !p.startsWith('blob:'));
  if (cleanPaths.length === 0) return;
  await supabase.storage.from(STORAGE_BUCKET).remove(cleanPaths);
}

// ============================================================================
// MEMORIES & GALLERY
// ============================================================================
export async function fetchMemories({ userId, isDemo }) {
  if (isDemo || !supabase || !userId) {
    return loadDemoStore().memories;
  }

  const { data, error } = await supabase
    .from('memories')
    .select('*, memory_media(*)')
    .eq('user_id', userId)
    .order('memory_date', { ascending: false });

  if (error) throw error;

  return Promise.all(
    (data || []).map(async (m) => {
      const media = await Promise.all(
        (m.memory_media || [])
          .sort((a, b) => a.sort_order - b.sort_order)
          .map(async (item) => ({
            ...item,
            url: await getSignedStorageUrl(item.storage_path),
          }))
      );
      return { ...m, media };
    })
  );
}

export async function createMemory({
  userId,
  isDemo,
  title,
  description,
  memory_date,
  category,
  location_name,
  latitude,
  longitude,
  tags = [],
  related_song_id = null,
  is_favorite = false,
  is_featured = false,
  photoFiles = [],
  videoFiles = [],
  addToTimeline = true,
}) {
  const tiltAngle = Number(((Math.random() - 0.5) * 7).toFixed(1));

  if (isDemo || !supabase || !userId) {
    const store = loadDemoStore();
    const memoryId = `demo-mem-${Date.now()}`;
    const media = [];

    for (const file of photoFiles) {
      const uploaded = await uploadPrivateFile('demo-user', 'photos', file, 'image');
      media.push({
        id: `demo-media-${crypto.randomUUID()}`,
        media_type: 'photo',
        url: uploaded.url,
        mime_type: uploaded.mimeType,
        file_size: uploaded.fileSize,
        caption: title,
      });
    }
    for (const file of videoFiles) {
      const uploaded = await uploadPrivateFile('demo-user', 'videos', file, 'video');
      media.push({
        id: `demo-media-${crypto.randomUUID()}`,
        media_type: 'video',
        url: uploaded.url,
        mime_type: uploaded.mimeType,
        file_size: uploaded.fileSize,
        caption: title,
      });
    }

    const newMemory = {
      id: memoryId,
      is_demo: false,
      title,
      description,
      memory_date,
      category,
      location_name,
      latitude: latitude ?? null,
      longitude: longitude ?? null,
      tags,
      related_song_id: related_song_id || null,
      is_favorite,
      is_featured,
      tilt_angle: tiltAngle,
      media,
      created_at: new Date().toISOString(),
    };

    store.memories = [newMemory, ...store.memories];

    if (addToTimeline) {
      const year = (memory_date || '').slice(0, 4) || new Date().getFullYear();
      store.timeline_events.push({
        id: `demo-tl-${Date.now()}`,
        memory_id: memoryId,
        chapter_title: `${year} — ${category}`,
        title,
        description,
        event_date: memory_date,
        category,
        image_url: media.find((x) => x.media_type === 'photo')?.url || null,
      });
    }

    if (location_name && latitude != null && longitude != null) {
      store.memory_locations.unshift({
        id: `demo-loc-${Date.now()}`,
        memory_id: memoryId,
        place_name: location_name,
        visit_date: memory_date,
        latitude: Number(latitude),
        longitude: Number(longitude),
        story: description,
        image_url: media.find((x) => x.media_type === 'photo')?.url || null,
      });
    }

    saveDemoStore(store);
    return newMemory;
  }

  // Connected Supabase flow
  const { data: memoryRow, error: memErr } = await supabase
    .from('memories')
    .insert({
      user_id: userId,
      title,
      description,
      memory_date,
      category,
      location_name,
      latitude: latitude ?? null,
      longitude: longitude ?? null,
      tags,
      related_song_id: related_song_id || null,
      is_favorite,
      is_featured,
      tilt_angle: tiltAngle,
    })
    .select()
    .single();

  if (memErr) throw memErr;

  const mediaRows = [];
  let sortOrder = 0;

  for (const file of photoFiles) {
    const uploaded = await uploadPrivateFile(userId, 'photos', file, 'image');
    mediaRows.push({
      memory_id: memoryRow.id,
      user_id: userId,
      media_type: 'photo',
      storage_path: uploaded.path,
      mime_type: uploaded.mimeType,
      file_size: uploaded.fileSize,
      caption: title,
      sort_order: sortOrder++,
    });
  }

  for (const file of videoFiles) {
    const uploaded = await uploadPrivateFile(userId, 'videos', file, 'video');
    mediaRows.push({
      memory_id: memoryRow.id,
      user_id: userId,
      media_type: 'video',
      storage_path: uploaded.path,
      mime_type: uploaded.mimeType,
      file_size: uploaded.fileSize,
      caption: title,
      sort_order: sortOrder++,
    });
  }

  let insertedMedia = [];
  if (mediaRows.length > 0) {
    const { data: mediaData, error: mediaErr } = await supabase
      .from('memory_media')
      .insert(mediaRows)
      .select();
    if (mediaErr) throw mediaErr;
    insertedMedia = mediaData || [];
  }

  const firstPhotoPath = insertedMedia.find((x) => x.media_type === 'photo')?.storage_path || null;

  if (addToTimeline) {
    const year = (memory_date || '').slice(0, 4) || new Date().getFullYear();
    await supabase.from('timeline_events').insert({
      user_id: userId,
      memory_id: memoryRow.id,
      chapter_title: `${year} — ${category}`,
      title,
      description,
      event_date: memory_date,
      category,
      cover_image_path: firstPhotoPath,
    });
  }

  if (location_name && latitude != null && longitude != null) {
    await supabase.from('memory_locations').insert({
      user_id: userId,
      memory_id: memoryRow.id,
      place_name: location_name,
      visit_date: memory_date,
      latitude: Number(latitude),
      longitude: Number(longitude),
      story: description,
      image_path: firstPhotoPath,
    });
  }

  return memoryRow;
}

export async function updateMemory({ userId, isDemo, id, updates }) {
  if (isDemo || !supabase || !userId) {
    const store = loadDemoStore();
    store.memories = store.memories.map((m) => (m.id === id ? { ...m, ...updates } : m));
    store.timeline_events = store.timeline_events.map((ev) =>
      ev.memory_id === id
        ? {
            ...ev,
            title: updates.title ?? ev.title,
            description: updates.description ?? ev.description,
            event_date: updates.memory_date ?? ev.event_date,
            category: updates.category ?? ev.category,
          }
        : ev
    );
    saveDemoStore(store);
    return store.memories.find((m) => m.id === id);
  }

  const { data, error } = await supabase
    .from('memories')
    .update(updates)
    .eq('id', id)
    .eq('user_id', userId)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function deleteMemory({ userId, isDemo, id }) {
  if (isDemo || !supabase || !userId) {
    const store = loadDemoStore();
    store.memories = store.memories.filter((m) => m.id !== id);
    store.timeline_events = store.timeline_events.filter((ev) => ev.memory_id !== id);
    store.memory_locations = store.memory_locations.filter((loc) => loc.memory_id !== id);
    saveDemoStore(store);
    return;
  }

  const { data: mediaList } = await supabase
    .from('memory_media')
    .select('storage_path')
    .eq('memory_id', id)
    .eq('user_id', userId);

  await removeStoragePaths((mediaList || []).map((x) => x.storage_path));

  const { error } = await supabase.from('memories').delete().eq('id', id).eq('user_id', userId);
  if (error) throw error;
}

// ============================================================================
// TIMELINE EVENTS
// ============================================================================
export async function fetchTimelineEvents({ userId, isDemo }) {
  if (isDemo || !supabase || !userId) {
    const events = loadDemoStore().timeline_events;
    return [...events].sort((a, b) => a.event_date.localeCompare(b.event_date));
  }

  const { data, error } = await supabase
    .from('timeline_events')
    .select('*')
    .eq('user_id', userId)
    .order('event_date', { ascending: true });
  if (error) throw error;

  return Promise.all(
    (data || []).map(async (ev) => ({
      ...ev,
      image_url: ev.cover_image_path ? await getSignedStorageUrl(ev.cover_image_path) : null,
    }))
  );
}

export async function saveTimelineEvent({ userId, isDemo, event, imageFile }) {
  let uploadedImage = null;
  if (imageFile) {
    uploadedImage = await uploadPrivateFile(userId || 'demo-user', 'timeline', imageFile, 'image');
  }

  if (isDemo || !supabase || !userId) {
    const store = loadDemoStore();
    if (event.id) {
      store.timeline_events = store.timeline_events.map((ev) =>
        ev.id === event.id
          ? {
              ...ev,
              ...event,
              image_url: uploadedImage ? uploadedImage.url : ev.image_url,
            }
          : ev
      );
    } else {
      store.timeline_events.push({
        ...event,
        id: `demo-tl-${Date.now()}`,
        image_url: uploadedImage?.url || null,
      });
    }
    saveDemoStore(store);
    return;
  }

  const payload = {
    user_id: userId,
    chapter_title: event.chapter_title,
    title: event.title,
    description: event.description,
    event_date: event.event_date,
    category: event.category,
  };
  if (uploadedImage) {
    payload.cover_image_path = uploadedImage.path;
  }

  if (event.id) {
    const { error } = await supabase
      .from('timeline_events')
      .update(payload)
      .eq('id', event.id)
      .eq('user_id', userId);
    if (error) throw error;
  } else {
    const { error } = await supabase.from('timeline_events').insert(payload);
    if (error) throw error;
  }
}

export async function deleteTimelineEvent({ userId, isDemo, id }) {
  if (isDemo || !supabase || !userId) {
    const store = loadDemoStore();
    store.timeline_events = store.timeline_events.filter((ev) => ev.id !== id);
    saveDemoStore(store);
    return;
  }
  const { error } = await supabase
    .from('timeline_events')
    .delete()
    .eq('id', id)
    .eq('user_id', userId);
  if (error) throw error;
}

// ============================================================================
// DIARY ENTRIES
// ============================================================================
export async function fetchDiaryEntries({ userId, isDemo }) {
  if (isDemo || !supabase || !userId) {
    return [...loadDemoStore().diary_entries].sort((a, b) =>
      b.entry_date.localeCompare(a.entry_date)
    );
  }
  const { data, error } = await supabase
    .from('diary_entries')
    .select('*')
    .eq('user_id', userId)
    .order('entry_date', { ascending: false });
  if (error) throw error;

  return Promise.all(
    (data || []).map(async (d) => ({
      ...d,
      image_url: d.image_path ? await getSignedStorageUrl(d.image_path) : null,
    }))
  );
}

export async function saveDiaryEntry({ userId, isDemo, entry, imageFile }) {
  let uploadedImage = null;
  if (imageFile) {
    uploadedImage = await uploadPrivateFile(userId || 'demo-user', 'diary', imageFile, 'image');
  }

  if (isDemo || !supabase || !userId) {
    const store = loadDemoStore();
    if (entry.id) {
      store.diary_entries = store.diary_entries.map((d) =>
        d.id === entry.id
          ? { ...d, ...entry, image_url: uploadedImage ? uploadedImage.url : d.image_url }
          : d
      );
    } else {
      store.diary_entries.unshift({
        ...entry,
        id: `demo-diary-${Date.now()}`,
        image_url: uploadedImage?.url || null,
      });
    }
    saveDemoStore(store);
    return;
  }

  const payload = {
    user_id: userId,
    title: entry.title,
    content: entry.content,
    entry_date: entry.entry_date,
    category: entry.category,
    mood: entry.mood || 'Nostalgic',
    is_private: entry.is_private ?? true,
  };
  if (uploadedImage) payload.image_path = uploadedImage.path;

  if (entry.id) {
    const { error } = await supabase
      .from('diary_entries')
      .update(payload)
      .eq('id', entry.id)
      .eq('user_id', userId);
    if (error) throw error;
  } else {
    const { error } = await supabase.from('diary_entries').insert(payload);
    if (error) throw error;
  }
}

export async function deleteDiaryEntry({ userId, isDemo, id }) {
  if (isDemo || !supabase || !userId) {
    const store = loadDemoStore();
    store.diary_entries = store.diary_entries.filter((d) => d.id !== id);
    saveDemoStore(store);
    return;
  }
  const { error } = await supabase
    .from('diary_entries')
    .delete()
    .eq('id', id)
    .eq('user_id', userId);
  if (error) throw error;
}

// ============================================================================
// MEMORY MAP LOCATIONS
// ============================================================================
export async function fetchLocations({ userId, isDemo }) {
  if (isDemo || !supabase || !userId) {
    return loadDemoStore().memory_locations;
  }
  const { data, error } = await supabase
    .from('memory_locations')
    .select('*')
    .eq('user_id', userId)
    .order('visit_date', { ascending: false });
  if (error) throw error;

  return Promise.all(
    (data || []).map(async (loc) => ({
      ...loc,
      image_url: loc.image_path ? await getSignedStorageUrl(loc.image_path) : null,
    }))
  );
}

export async function saveLocation({ userId, isDemo, location, imageFile }) {
  let uploadedImage = null;
  if (imageFile) {
    uploadedImage = await uploadPrivateFile(userId || 'demo-user', 'locations', imageFile, 'image');
  }

  if (isDemo || !supabase || !userId) {
    const store = loadDemoStore();
    const record = {
      ...location,
      id: location.id || `demo-loc-${Date.now()}`,
      latitude: Number(location.latitude),
      longitude: Number(location.longitude),
      image_url: uploadedImage?.url || location.image_url || null,
    };
    if (location.id) {
      store.memory_locations = store.memory_locations.map((l) =>
        l.id === location.id ? record : l
      );
    } else {
      store.memory_locations.unshift(record);
    }
    saveDemoStore(store);
    return record;
  }

  const payload = {
    user_id: userId,
    place_name: location.place_name,
    visit_date: location.visit_date,
    latitude: Number(location.latitude),
    longitude: Number(location.longitude),
    story: location.story || '',
    is_private: location.is_private ?? true,
  };
  if (uploadedImage) payload.image_path = uploadedImage.path;

  if (location.id) {
    const { data, error } = await supabase
      .from('memory_locations')
      .update(payload)
      .eq('id', location.id)
      .eq('user_id', userId)
      .select()
      .single();
    if (error) throw error;
    return data;
  }

  const { data, error } = await supabase
    .from('memory_locations')
    .insert(payload)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function deleteLocation({ userId, isDemo, id }) {
  if (isDemo || !supabase || !userId) {
    const store = loadDemoStore();
    store.memory_locations = store.memory_locations.filter((l) => l.id !== id);
    saveDemoStore(store);
    return;
  }
  const { error } = await supabase
    .from('memory_locations')
    .delete()
    .eq('id', id)
    .eq('user_id', userId);
  if (error) throw error;
}

// ============================================================================
// MUSIC & PLAYLISTS
// ============================================================================
export async function fetchSongs({ userId, isDemo }) {
  if (isDemo || !supabase || !userId) {
    return loadDemoStore().songs;
  }
  const { data, error } = await supabase
    .from('songs')
    .select('*')
    .eq('user_id', userId)
    .order('sort_order', { ascending: true });
  if (error) throw error;

  return Promise.all(
    (data || []).map(async (song) => ({
      ...song,
      audio_url: await getSignedStorageUrl(song.audio_path),
      cover_url: song.cover_path ? await getSignedStorageUrl(song.cover_path) : null,
    }))
  );
}

export async function createSong({ userId, isDemo, title, artist, memory_note, audioFile, coverFile }) {
  if (!audioFile) throw new Error('Please choose an audio file (MP3, WAV, OGG, M4A).');
  const uploadedAudio = await uploadPrivateFile(userId || 'demo-user', 'audio', audioFile, 'audio');
  const uploadedCover = coverFile
    ? await uploadPrivateFile(userId || 'demo-user', 'covers', coverFile, 'image')
    : null;

  if (isDemo || !supabase || !userId) {
    const store = loadDemoStore();
    const newSong = {
      id: `demo-song-${Date.now()}`,
      title,
      artist,
      memory_note,
      audio_url: uploadedAudio.url,
      cover_url: uploadedCover?.url || null,
      sort_order: store.songs.length,
    };
    store.songs.push(newSong);
    saveDemoStore(store);
    return newSong;
  }

  const { data, error } = await supabase
    .from('songs')
    .insert({
      user_id: userId,
      title,
      artist,
      memory_note,
      audio_path: uploadedAudio.path,
      cover_path: uploadedCover?.path || null,
    })
    .select()
    .single();
  if (error) throw error;
  return {
    ...data,
    audio_url: uploadedAudio.url,
    cover_url: uploadedCover?.url || null,
  };
}

export async function deleteSong({ userId, isDemo, song }) {
  if (isDemo || !supabase || !userId) {
    const store = loadDemoStore();
    store.songs = store.songs.filter((s) => s.id !== song.id);
    saveDemoStore(store);
    return;
  }
  await removeStoragePaths([song.audio_path, song.cover_path]);
  const { error } = await supabase.from('songs').delete().eq('id', song.id).eq('user_id', userId);
  if (error) throw error;
}

// ============================================================================
// FUTURE LETTERS (Server-Time Validated when Supabase connected)
// ============================================================================
export async function fetchFutureLetters({ userId, isDemo }) {
  if (isDemo || !supabase || !userId) {
    const now = Date.now();
    return loadDemoStore().future_letters.map((l) => {
      const unlockMs = new Date(l.unlock_at).getTime();
      const isUnlocked = !l.is_sealed || unlockMs <= now;
      return {
        ...l,
        body: isUnlocked ? l.body : null,
        is_unlocked: isUnlocked,
        server_now: new Date(now).toISOString(),
      };
    });
  }

  // Calls Postgres SECURITY DEFINER RPC so server now() determines unlock & redacts locked bodies
  const { data, error } = await supabase.rpc('get_my_future_letters');
  if (error) throw error;
  return data || [];
}

export async function openFutureLetter({ userId, isDemo, letterId }) {
  if (isDemo || !supabase || !userId) {
    const store = loadDemoStore();
    const now = Date.now();
    const target = store.future_letters.find((l) => l.id === letterId);
    if (!target) throw new Error('Letter not found.');
    if (target.is_sealed && new Date(target.unlock_at).getTime() > now) {
      throw new Error('This letter is still sealed until its opening date.');
    }
    target.opened_at = target.opened_at || new Date(now).toISOString();
    saveDemoStore(store);
    return { ...target, is_unlocked: true };
  }

  const { data, error } = await supabase.rpc('open_future_letter', { p_letter_id: letterId });
  if (error) throw error;
  return Array.isArray(data) ? data[0] : data;
}

export async function saveFutureLetter({ userId, isDemo, letter }) {
  if (isDemo || !supabase || !userId) {
    const store = loadDemoStore();
    if (letter.id) {
      const existing = store.future_letters.find((l) => l.id === letter.id);
      if (existing?.is_sealed) {
        throw new Error('Sealed letters cannot be edited once locked.');
      }
      store.future_letters = store.future_letters.map((l) =>
        l.id === letter.id ? { ...l, ...letter } : l
      );
    } else {
      store.future_letters.unshift({
        ...letter,
        id: `demo-letter-${Date.now()}`,
        written_date: new Date().toISOString(),
        opened_at: null,
      });
    }
    saveDemoStore(store);
    return;
  }

  if (letter.id) {
    const { error } = await supabase
      .from('future_letters')
      .update({
        title: letter.title,
        body: letter.body,
        unlock_at: letter.unlock_at,
        is_sealed: letter.is_sealed,
        wax_seal_color: letter.wax_seal_color || '#7B2D26',
      })
      .eq('id', letter.id)
      .eq('user_id', userId);
    if (error) throw error;
  } else {
    const { error } = await supabase.from('future_letters').insert({
      user_id: userId,
      title: letter.title,
      body: letter.body,
      unlock_at: letter.unlock_at,
      is_sealed: letter.is_sealed ?? false,
      wax_seal_color: letter.wax_seal_color || '#7B2D26',
    });
    if (error) throw error;
  }
}

export async function deleteFutureLetter({ userId, isDemo, id }) {
  if (isDemo || !supabase || !userId) {
    const store = loadDemoStore();
    store.future_letters = store.future_letters.filter((l) => l.id !== id);
    saveDemoStore(store);
    return;
  }
  const { error } = await supabase
    .from('future_letters')
    .delete()
    .eq('id', id)
    .eq('user_id', userId);
  if (error) throw error;
}

// ============================================================================
// ARCHIVE STATS & JSON BACKUP EXPORT
// ============================================================================
export async function fetchArchiveOverview({ userId, isDemo }) {
  const [memories, timeline, diary, locations, songs, letters] = await Promise.all([
    fetchMemories({ userId, isDemo }),
    fetchTimelineEvents({ userId, isDemo }),
    fetchDiaryEntries({ userId, isDemo }),
    fetchLocations({ userId, isDemo }),
    fetchSongs({ userId, isDemo }),
    fetchFutureLetters({ userId, isDemo }),
  ]);

  let photoCount = 0;
  let videoCount = 0;
  for (const m of memories) {
    for (const item of m.media || []) {
      if (item.media_type === 'photo') photoCount += 1;
      if (item.media_type === 'video') videoCount += 1;
    }
  }

  return {
    stats: {
      photos: photoCount,
      videos: videoCount,
      stories: memories.length + diary.length,
      events: timeline.length,
      locations: locations.length,
      songs: songs.length,
      letters: letters.length,
    },
    memories,
    timeline,
    diary,
    locations,
    songs,
    letters,
  };
}

export async function exportArchiveBackup({ userId, isDemo }) {
  const overview = await fetchArchiveOverview({ userId, isDemo });
  const payload = {
    exported_at: new Date().toISOString(),
    mode: isDemo ? 'demo_local_preview' : 'supabase_authenticated',
    note: 'Sealed future letters whose unlock_at is in the future remain redacted for integrity.',
    archive: overview,
  };

  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `life-archive-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}
