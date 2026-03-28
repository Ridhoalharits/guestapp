-- Migration: Multi-Event Support
-- Run this in the Supabase SQL Editor
-- Safe to run multiple times (uses IF NOT EXISTS / ON CONFLICT)

-- 1. Create events table
CREATE TABLE IF NOT EXISTS events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  date DATE NOT NULL,
  description TEXT DEFAULT '',
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 2. Add event_id column to guestlist (nullable initially for existing rows)
ALTER TABLE guestlist ADD COLUMN IF NOT EXISTS event_id UUID;

-- 3. Create a legacy event for pre-existing guests
INSERT INTO events (id, name, date, description)
VALUES (
  '00000000-0000-0000-0000-000000000000',
  'Legacy Event',
  CURRENT_DATE,
  'Auto-created during migration for existing guests'
)
ON CONFLICT (id) DO NOTHING;

-- 4. Backfill existing rows
UPDATE guestlist
SET event_id = '00000000-0000-0000-0000-000000000000'
WHERE event_id IS NULL;

-- 5. Make event_id NOT NULL
ALTER TABLE guestlist ALTER COLUMN event_id SET NOT NULL;

-- 6. Add foreign key with CASCADE delete
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE constraint_name = 'fk_guestlist_event'
  ) THEN
    ALTER TABLE guestlist
      ADD CONSTRAINT fk_guestlist_event
      FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE;
  END IF;
END $$;

-- 7. Index for query performance
CREATE INDEX IF NOT EXISTS idx_guestlist_event_id ON guestlist(event_id);

-- 8. Enable RLS on events table
ALTER TABLE events ENABLE ROW LEVEL SECURITY;

-- 9. Policy: authenticated users can manage events
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE tablename = 'events' AND policyname = 'Authenticated users can manage events'
  ) THEN
    CREATE POLICY "Authenticated users can manage events"
      ON events FOR ALL TO authenticated USING (true) WITH CHECK (true);
  END IF;
END $$;
