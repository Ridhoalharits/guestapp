-- Migration: Event Ownership
-- Restricts each event to its creator — other accounts cannot see or manage it.
-- Run this in the Supabase SQL Editor after migration-multi-event.sql

-- 1. Add created_by column (nullable so existing rows are not broken)
ALTER TABLE events ADD COLUMN IF NOT EXISTS created_by UUID REFERENCES auth.users(id);

-- 2. Drop the old permissive policy that allowed all authenticated users to manage all events
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_policies
    WHERE tablename = 'events' AND policyname = 'Authenticated users can manage events'
  ) THEN
    DROP POLICY "Authenticated users can manage events" ON events;
  END IF;
END $$;

-- 3. Row-level policies: each user only sees and manages their own events
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE tablename = 'events' AND policyname = 'Users can view own events'
  ) THEN
    CREATE POLICY "Users can view own events"
      ON events FOR SELECT TO authenticated
      USING (created_by = auth.uid());
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE tablename = 'events' AND policyname = 'Users can insert own events'
  ) THEN
    CREATE POLICY "Users can insert own events"
      ON events FOR INSERT TO authenticated
      WITH CHECK (created_by = auth.uid());
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE tablename = 'events' AND policyname = 'Users can update own events'
  ) THEN
    CREATE POLICY "Users can update own events"
      ON events FOR UPDATE TO authenticated
      USING (created_by = auth.uid())
      WITH CHECK (created_by = auth.uid());
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE tablename = 'events' AND policyname = 'Users can delete own events'
  ) THEN
    CREATE POLICY "Users can delete own events"
      ON events FOR DELETE TO authenticated
      USING (created_by = auth.uid());
  END IF;
END $$;
