# Supabase Setup & Security Guide — LIFE ARCHIVE

This guide explains how to connect **LIFE ARCHIVE** to your private Supabase backend for permanent cloud storage, PostgreSQL persistence, private media buckets, and server-validated Future Letters.

## 1. Create a Supabase Project

1. Go to [supabase.com](https://supabase.com) and create a new project.
2. Wait for the PostgreSQL database and Storage service to finish provisioning.

## 2. Run the Database Schema & RLS Policies

1. Open **SQL Editor** in your Supabase Dashboard.
2. Copy the entire contents of `database/schema.sql` (or `database.sql`).
3. Run the script. This creates:
   - All 9 tables: `profiles`, `memories`, `memory_media`, `timeline_events`, `diary_entries`, `memory_locations`, `playlists`, `songs`, and `future_letters`.
   - Automatic `updated_at` triggers and signup `profiles` trigger.
   - Strict **Row Level Security (RLS)** policies so every user can only read/write their own rows.
   - Server-side `get_my_future_letters()` and `open_future_letter(uuid)` PostgreSQL functions that validate `unlock_at <= now()` using the database server clock.
   - The private `life-archive-media` Storage bucket (50 MB file size limit, validated MIME types) with per-user folder RLS policies (`<user_id>/...`).

## 3. Configure Environment Variables

1. Copy `.env.example` to `.env` in the repository root (`D:\LIFE ARCHIVE\.env`).
2. Fill in your project credentials from **Project Settings -> API**:
   ```env
   VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
   VITE_SUPABASE_ANON_KEY=YOUR_PUBLISHABLE_ANON_KEY
   VITE_SUPABASE_STORAGE_BUCKET=life-archive-media
   ```
3. **Never** put `service_role` keys in `.env` or anywhere in `frontend/`.

## 4. Authentication Settings

- Under **Authentication -> Providers -> Email**, ensure Email signup/login is enabled.
- If you want immediate login during local testing without email verification links, you may temporarily disable "Confirm email" in Supabase Auth settings (re-enable for production).

## 5. Privacy & Backup Notes

- All photos, videos, and audio files live in a **private** bucket and are served exclusively via short-lived signed URLs (`createSignedUrl`) for the authenticated owner.
- You can export a full JSON backup of your archive at any time from the **Archive Dashboard**.
