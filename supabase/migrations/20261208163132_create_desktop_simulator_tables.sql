/*
# Desktop simulator tables (notes, media, game scores)

1. New Tables
- `notes`: text notes for the Notes app.
  - `id` (uuid, primary key)
  - `title` (text)
  - `content` (text)
  - `created_at`, `updated_at` (timestamps)
- `media_items`: uploaded media metadata for the Media / Drawing apps. Binary
  content lives in Supabase Storage (public `media` bucket); this table stores
  name, kind (image/video/audio/file), source (files/photos/drawing), public
  url, storage path and size.
- `game_scores`: high scores for the offline games (snake, 2048, minesweeper)
  - `game` (text), `score` (integer), `created_at`.

2. Storage
- Insert a public storage bucket `media` (idempotent) used to store uploaded
  files and saved drawings.

3. Security
- Single-tenant app with no sign-in, so all policies target `anon,
  authenticated` and allow full CRUD on the three tables (data is intentionally
  shared/public on this device simulator).
- RLS enabled on all three tables, four separate verb policies each.
- Storage object policies scoped to `bucket_id = 'media'` for read/insert/delete.
- Explicit grants for anon + authenticated (+ service_role where useful).
*/

CREATE TABLE IF NOT EXISTS notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL DEFAULT '',
  content text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS media_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  kind text NOT NULL,
  source text NOT NULL,
  url text NOT NULL,
  storage_path text,
  size bigint NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS game_scores (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  game text NOT NULL,
  score integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE media_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE game_scores ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON notes TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON media_items TO anon, authenticated;
GRANT SELECT, INSERT ON game_scores TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON notes TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON media_items TO service_role;

DROP POLICY IF EXISTS "notes_select" ON notes;
CREATE POLICY "notes_select" ON notes FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "notes_insert" ON notes;
CREATE POLICY "notes_insert" ON notes FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "notes_update" ON notes;
CREATE POLICY "notes_update" ON notes FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "notes_delete" ON notes;
CREATE POLICY "notes_delete" ON notes FOR DELETE TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "media_select" ON media_items;
CREATE POLICY "media_select" ON media_items FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "media_insert" ON media_items;
CREATE POLICY "media_insert" ON media_items FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "media_update" ON media_items;
CREATE POLICY "media_update" ON media_items FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "media_delete" ON media_items;
CREATE POLICY "media_delete" ON media_items FOR DELETE TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "scores_select" ON game_scores;
CREATE POLICY "scores_select" ON game_scores FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "scores_insert" ON game_scores;
CREATE POLICY "scores_insert" ON game_scores FOR INSERT TO anon, authenticated WITH CHECK (true);

INSERT INTO storage.buckets (id, name, public)
VALUES ('media', 'media', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "media bucket read" ON storage.objects;
CREATE POLICY "media bucket read" ON storage.objects
FOR SELECT TO anon, authenticated USING (bucket_id = 'media');

DROP POLICY IF EXISTS "media bucket upload" ON storage.objects;
CREATE POLICY "media bucket upload" ON storage.objects
FOR INSERT TO anon, authenticated WITH CHECK (bucket_id = 'media');

DROP POLICY IF EXISTS "media bucket delete" ON storage.objects;
CREATE POLICY "media bucket delete" ON storage.objects
FOR DELETE TO anon, authenticated USING (bucket_id = 'media');
