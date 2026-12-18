-- ============================================================================
-- LIFE ARCHIVE — Vintage Scrapbook 3D | Personal Memory Website
-- PostgreSQL / Supabase Complete Database Schema, RLS, Storage & Server RPCs
-- ============================================================================

-- Extensions
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ----------------------------------------------------------------------------
-- Helper: updated_at trigger function
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- ============================================================================
-- 1. PROFILES
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text,
  archive_title text NOT NULL DEFAULT 'My Life Archive',
  archive_tagline text NOT NULL DEFAULT 'Every Moment Has a Story',
  bio text DEFAULT '',
  birth_year integer,
  avatar_path text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own profile"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "Users can insert own profile"
  ON public.profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Auto-create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1))
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============================================================================
-- 2. MEMORIES
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.memories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text DEFAULT '',
  memory_date date NOT NULL,
  category text NOT NULL DEFAULT 'Others',
  location_name text DEFAULT '',
  latitude double precision,
  longitude double precision,
  tags text[] NOT NULL DEFAULT '{}',
  related_song_id uuid,
  is_favorite boolean NOT NULL DEFAULT false,
  is_featured boolean NOT NULL DEFAULT false,
  tilt_angle numeric(4,2) NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_memories_user_date ON public.memories(user_id, memory_date DESC);
CREATE INDEX IF NOT EXISTS idx_memories_category ON public.memories(user_id, category);

CREATE TRIGGER trg_memories_updated_at
  BEFORE UPDATE ON public.memories
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.memories ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage own memories"
  ON public.memories FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- ============================================================================
-- 3. MEMORY MEDIA (Photos & Videos stored in private Supabase Storage)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.memory_media (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  memory_id uuid NOT NULL REFERENCES public.memories(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  media_type text NOT NULL CHECK (media_type IN ('photo', 'video')),
  storage_path text NOT NULL,
  mime_type text NOT NULL,
  file_size bigint NOT NULL DEFAULT 0,
  caption text DEFAULT '',
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_memory_media_memory ON public.memory_media(memory_id);
CREATE INDEX IF NOT EXISTS idx_memory_media_user ON public.memory_media(user_id);

ALTER TABLE public.memory_media ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage own memory media"
  ON public.memory_media FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- ============================================================================
-- 4. TIMELINE EVENTS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.timeline_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  memory_id uuid REFERENCES public.memories(id) ON DELETE SET NULL,
  chapter_title text DEFAULT '',
  title text NOT NULL,
  description text DEFAULT '',
  event_date date NOT NULL,
  category text NOT NULL DEFAULT 'Others',
  cover_image_path text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_timeline_user_date ON public.timeline_events(user_id, event_date ASC);

CREATE TRIGGER trg_timeline_updated_at
  BEFORE UPDATE ON public.timeline_events
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.timeline_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage own timeline events"
  ON public.timeline_events FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- ============================================================================
-- 5. DIARY ENTRIES
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.diary_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  content text NOT NULL,
  entry_date date NOT NULL,
  category text NOT NULL DEFAULT 'Reflection',
  mood text DEFAULT 'Nostalgic',
  image_path text,
  is_private boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_diary_user_date ON public.diary_entries(user_id, entry_date DESC);

CREATE TRIGGER trg_diary_updated_at
  BEFORE UPDATE ON public.diary_entries
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.diary_entries ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage own diary entries"
  ON public.diary_entries FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- ============================================================================
-- 6. MEMORY LOCATIONS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.memory_locations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  memory_id uuid REFERENCES public.memories(id) ON DELETE SET NULL,
  place_name text NOT NULL,
  visit_date date NOT NULL,
  latitude double precision NOT NULL,
  longitude double precision NOT NULL,
  story text DEFAULT '',
  image_path text,
  is_private boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_locations_user ON public.memory_locations(user_id, visit_date DESC);

CREATE TRIGGER trg_locations_updated_at
  BEFORE UPDATE ON public.memory_locations
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.memory_locations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage own memory locations"
  ON public.memory_locations FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- ============================================================================
-- 7. PLAYLISTS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.playlists (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  description text DEFAULT '',
  cover_image_path text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_playlists_updated_at
  BEFORE UPDATE ON public.playlists
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.playlists ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage own playlists"
  ON public.playlists FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- ============================================================================
-- 8. SONGS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.songs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  playlist_id uuid REFERENCES public.playlists(id) ON DELETE SET NULL,
  title text NOT NULL,
  artist text NOT NULL,
  memory_note text DEFAULT '',
  audio_path text NOT NULL,
  cover_path text,
  duration_seconds integer DEFAULT 0,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_songs_user ON public.songs(user_id, sort_order ASC);

ALTER TABLE public.songs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage own songs"
  ON public.songs FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Link memories.related_song_id -> songs(id)
ALTER TABLE public.memories
  DROP CONSTRAINT IF EXISTS fk_memories_related_song;
ALTER TABLE public.memories
  ADD CONSTRAINT fk_memories_related_song
  FOREIGN KEY (related_song_id) REFERENCES public.songs(id) ON DELETE SET NULL;

-- ============================================================================
-- 9. FUTURE LETTERS (Server-Validated Time Capsule)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.future_letters (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  body text NOT NULL,
  written_date timestamptz NOT NULL DEFAULT now(),
  unlock_at timestamptz NOT NULL,
  is_sealed boolean NOT NULL DEFAULT false,
  wax_seal_color text NOT NULL DEFAULT '#7B2D26',
  opened_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_future_letters_user ON public.future_letters(user_id, unlock_at ASC);

CREATE TRIGGER trg_future_letters_updated_at
  BEFORE UPDATE ON public.future_letters
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.future_letters ENABLE ROW LEVEL SECURITY;

-- Strict SELECT: Sealed letters CANNOT be read directly before server now() >= unlock_at
CREATE POLICY "Users can read unlocked or unsealed own letters"
  ON public.future_letters FOR SELECT
  USING (
    auth.uid() = user_id
    AND (is_sealed = false OR unlock_at <= now())
  );

CREATE POLICY "Users can insert own letters"
  ON public.future_letters FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Strict UPDATE: Sealed letters cannot be edited once sealed
CREATE POLICY "Users can update unsealed own letters"
  ON public.future_letters FOR UPDATE
  USING (auth.uid() = user_id AND is_sealed = false)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own letters"
  ON public.future_letters FOR DELETE
  USING (auth.uid() = user_id);

-- Server-safe RPC: Lists all envelopes with body redacted when sealed & locked
CREATE OR REPLACE FUNCTION public.get_my_future_letters()
RETURNS TABLE (
  id uuid,
  title text,
  body text,
  written_date timestamptz,
  unlock_at timestamptz,
  is_sealed boolean,
  wax_seal_color text,
  opened_at timestamptz,
  is_unlocked boolean,
  server_now timestamptz,
  created_at timestamptz
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  RETURN QUERY
  SELECT
    fl.id,
    fl.title,
    CASE
      WHEN fl.is_sealed AND fl.unlock_at > now() THEN NULL
      ELSE fl.body
    END AS body,
    fl.written_date,
    fl.unlock_at,
    fl.is_sealed,
    fl.wax_seal_color,
    fl.opened_at,
    (NOT fl.is_sealed OR fl.unlock_at <= now()) AS is_unlocked,
    now() AS server_now,
    fl.created_at
  FROM public.future_letters fl
  WHERE fl.user_id = auth.uid()
  ORDER BY fl.unlock_at ASC;
END;
$$;

-- Server-safe RPC: Unlocks & returns letter only if server now() >= unlock_at
CREATE OR REPLACE FUNCTION public.open_future_letter(p_letter_id uuid)
RETURNS TABLE (
  id uuid,
  title text,
  body text,
  written_date timestamptz,
  unlock_at timestamptz,
  is_sealed boolean,
  wax_seal_color text,
  opened_at timestamptz,
  server_now timestamptz
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_letter public.future_letters%ROWTYPE;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT * INTO v_letter
  FROM public.future_letters
  WHERE id = p_letter_id AND user_id = auth.uid();

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Letter not found';
  END IF;

  IF v_letter.is_sealed AND v_letter.unlock_at > now() THEN
    RAISE EXCEPTION 'This letter is sealed until % (server time: %)', v_letter.unlock_at, now();
  END IF;

  IF v_letter.opened_at IS NULL THEN
    UPDATE public.future_letters
    SET opened_at = now()
    WHERE id = p_letter_id AND user_id = auth.uid()
    RETURNING * INTO v_letter;
  END IF;

  RETURN QUERY
  SELECT
    v_letter.id,
    v_letter.title,
    v_letter.body,
    v_letter.written_date,
    v_letter.unlock_at,
    v_letter.is_sealed,
    v_letter.wax_seal_color,
    v_letter.opened_at,
    now() AS server_now;
END;
$$;

-- ============================================================================
-- 10. PRIVATE STORAGE BUCKET & RLS POLICIES
-- ============================================================================
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'life-archive-media',
  'life-archive-media',
  false,
  52428800, -- 50 MB max per file
  ARRAY[
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/gif',
    'video/mp4',
    'video/webm',
    'video/quicktime',
    'audio/mpeg',
    'audio/mp4',
    'audio/wav',
    'audio/ogg',
    'audio/webm'
  ]
)
ON CONFLICT (id) DO UPDATE
SET public = false,
    file_size_limit = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types;

CREATE POLICY "Users can read own archive files"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'life-archive-media'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "Users can upload own archive files"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'life-archive-media'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "Users can update own archive files"
  ON storage.objects FOR UPDATE
  USING (
    bucket_id = 'life-archive-media'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "Users can delete own archive files"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'life-archive-media'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );
