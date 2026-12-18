// Local SVG artwork generator so demo samples render crisply without external hotlinks
function makeVintagePlate(title, subtitle, palette = ['#654B38', '#B69A73', '#E6D7BB']) {
  const [bg1, bg2, paper] = palette;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" viewBox="0 0 800 600">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${bg1}"/>
        <stop offset="100%" stop-color="${bg2}"/>
      </linearGradient>
    </defs>
    <rect width="800" height="600" fill="url(#g)"/>
    <rect x="34" y="34" width="732" height="532" fill="none" stroke="${paper}" stroke-opacity="0.45" stroke-width="2" stroke-dasharray="8 6"/>
    <circle cx="400" cy="255" r="110" fill="${paper}" fill-opacity="0.16" stroke="${paper}" stroke-opacity="0.5"/>
    <path d="M295 320 Q400 215 505 320" fill="none" stroke="${paper}" stroke-width="3" stroke-opacity="0.7"/>
    <text x="400" y="255" text-anchor="middle" fill="${paper}" font-family="Georgia, serif" font-size="24" letter-spacing="4">DEMO ARCHIVE PLATE</text>
    <text x="400" y="425" text-anchor="middle" fill="${paper}" font-family="Georgia, serif" font-size="30" font-style="italic">${title}</text>
    <text x="400" y="468" text-anchor="middle" fill="${paper}" fill-opacity="0.82" font-family="sans-serif" font-size="14" letter-spacing="3">${subtitle}</text>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export const MEMORY_CATEGORIES = [
  'Childhood',
  'School Days',
  'Family',
  'Friends',
  'Travel',
  'Special Moments',
  'Achievements',
  'Others',
];

export const DIARY_CATEGORIES = [
  'Reflection',
  'Gratitude',
  'Travel Note',
  'Milestone',
  'Letters & Dreams',
  'Daily Life',
];

export function createInitialDemoState() {
  return {
    profile: {
      id: 'demo-user',
      full_name: 'Demo Archivist',
      archive_title: 'LIFE ARCHIVE',
      archive_tagline: 'Every Moment Has a Story',
      bio: 'Demo preview mode: explore the vintage 3D scrapbook, test adding photos, writing diary pages, pinning real map places, and sealing future letters.',
    },
    memories: [
      {
        id: 'demo-mem-1',
        is_demo: true,
        title: '[Demo Sample] Early Album Cover Plate',
        description:
          'Demo sample entry illustrating how a childhood photograph sits inside a tilted polaroid frame with warm sepia tones.',
        memory_date: '2010-06-14',
        category: 'Childhood',
        location_name: 'Demo Archive Room',
        tags: ['demo', 'album', 'childhood'],
        is_favorite: true,
        is_featured: true,
        tilt_angle: -3,
        media: [
          {
            id: 'demo-media-1',
            media_type: 'photo',
            url: makeVintagePlate('Chapter I — Childhood', 'DEMO SAMPLE • 2010', ['#564132', '#9A744F', '#F4EBDD']),
            caption: 'Demo Sample Plate I',
          },
        ],
      },
      {
        id: 'demo-mem-2',
        is_demo: true,
        title: '[Demo Sample] Notebook & Graduation Study',
        description:
          'Demo sample entry representing school days and milestones. Replace or delete demo items at any time.',
        memory_date: '2018-05-20',
        category: 'School Days',
        location_name: 'Demo Study Desk',
        tags: ['demo', 'school', 'milestone'],
        is_favorite: false,
        is_featured: true,
        tilt_angle: 2.5,
        media: [
          {
            id: 'demo-media-2',
            media_type: 'photo',
            url: makeVintagePlate('Chapter II — School Days', 'DEMO SAMPLE • 2018', ['#4F513F', '#8E7B5B', '#F4EBDD']),
            caption: 'Demo Sample Plate II',
          },
        ],
      },
      {
        id: 'demo-mem-3',
        is_demo: true,
        title: '[Demo Sample] Golden Hour Postcard',
        description:
          'Demo sample entry showcasing travel photography and featured memories in your scrapbook gallery.',
        memory_date: '2024-09-08',
        category: 'Travel',
        location_name: 'Demo Postcard Desk',
        tags: ['demo', 'travel', 'film'],
        is_favorite: true,
        is_featured: true,
        tilt_angle: -1.8,
        media: [
          {
            id: 'demo-media-3',
            media_type: 'photo',
            url: makeVintagePlate('Chapter III — Journeys', 'DEMO SAMPLE • 2024', ['#654B38', '#B69A73', '#F4EBDD']),
            caption: 'Demo Sample Plate III',
          },
        ],
      },
    ],
    timeline_events: [
      {
        id: 'demo-tl-1',
        is_demo: true,
        chapter_title: '2005 — The Beginning (Demo)',
        title: '[Demo Sample] Opening Chapter',
        description: 'Placeholder milestone chapter. Users can edit, delete, or add real chapters from any year.',
        event_date: '2005-01-01',
        category: 'Childhood',
        image_url: makeVintagePlate('2005 — The Beginning', 'DEMO CHAPTER', ['#543D2F', '#9E7B56', '#F4EBDD']),
      },
      {
        id: 'demo-tl-2',
        is_demo: true,
        chapter_title: '2015 — School Days (Demo)',
        title: '[Demo Sample] Notebooks & Friends',
        description: 'Placeholder chapter demonstrating multi-year grouping inside the personal history book.',
        event_date: '2015-09-01',
        category: 'School Days',
        image_url: makeVintagePlate('2015 — School Days', 'DEMO CHAPTER', ['#5C5A45', '#A67C52', '#F4EBDD']),
      },
      {
        id: 'demo-tl-3',
        is_demo: true,
        chapter_title: '2025 — A New Chapter (Demo)',
        title: '[Demo Sample] Archiving Today',
        description: 'Every new memory saved through Add Memories appears automatically on your timeline.',
        event_date: '2025-03-15',
        category: 'Achievements',
        image_url: makeVintagePlate('2025 — A New Chapter', 'DEMO CHAPTER', ['#654B38', '#B69A73', '#F4EBDD']),
      },
    ],
    diary_entries: [
      {
        id: 'demo-diary-1',
        is_demo: true,
        title: '[Demo Sample] Welcome to Your Private Journal',
        content:
          'This demo entry shows the lined cream journal layout with a stamped date.\n\nWrite freely here—when connected to Supabase, your entries are protected by private Row Level Security so only your account can read them.',
        entry_date: '2026-12-19',
        category: 'Reflection',
        mood: 'Nostalgic',
        is_private: true,
      },
    ],
    // No fake coordinates: start empty so users pin genuine places on the map
    memory_locations: [],
    playlists: [
      {
        id: 'demo-playlist-1',
        name: 'Demo Vinyl Shelf',
        description: 'Upload your own MP3, WAV, or OGG files to build your personal soundtrack.',
      },
    ],
    songs: [],
    future_letters: [
      {
        id: 'demo-letter-ready',
        is_demo: true,
        title: '[Demo Sample] A Ready-to-Open Time Capsule',
        body: 'Demo letter sample: Because this envelope’s unlock date has already passed, you can break the digital wax seal and read what was preserved.',
        written_date: '2024-01-01T09:00:00Z',
        unlock_at: '2025-01-01T09:00:00Z',
        is_sealed: true,
        wax_seal_color: '#7B2D26',
        opened_at: null,
      },
      {
        id: 'demo-letter-locked',
        is_demo: true,
        title: '[Demo Sample] Sealed Until 2029',
        body: 'Demo locked letter content—kept sealed until unlock date.',
        written_date: '2026-06-01T12:00:00Z',
        unlock_at: '2029-06-01T12:00:00Z',
        is_sealed: true,
        wax_seal_color: '#654B38',
        opened_at: null,
      },
      {
        id: 'demo-letter-draft',
        is_demo: true,
        title: '[Demo Sample] Unsealed Draft Letter',
        body: 'You can edit unsealed letters freely before pressing the wax seal to lock them until your chosen future date.',
        written_date: '2026-12-15T10:00:00Z',
        unlock_at: '2028-12-15T10:00:00Z',
        is_sealed: false,
        wax_seal_color: '#77745A',
        opened_at: null,
      },
    ],
  };
}
