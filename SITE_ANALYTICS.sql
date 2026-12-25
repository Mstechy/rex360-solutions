-- Run once in the Supabase SQL editor.
-- Stores anonymous activity only; never send form fields, email, phone, or payment data here.
CREATE TABLE IF NOT EXISTS public.site_events (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  created_at timestamptz NOT NULL DEFAULT now(),
  visitor_id uuid NOT NULL,
  session_id text,
  event_type text NOT NULL,
  event_label text,
  page_path text NOT NULL,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb
);

-- Safe upgrades for installations created from an older version of this file.
ALTER TABLE public.site_events ADD COLUMN IF NOT EXISTS session_id text;
ALTER TABLE public.site_events ADD COLUMN IF NOT EXISTS metadata jsonb NOT NULL DEFAULT '{}'::jsonb;
ALTER TABLE public.site_events DROP CONSTRAINT IF EXISTS site_events_event_type_check;

CREATE INDEX IF NOT EXISTS site_events_created_at_idx ON public.site_events (created_at DESC);
CREATE INDEX IF NOT EXISTS site_events_visitor_id_idx ON public.site_events (visitor_id);

ALTER TABLE public.site_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Visitors can record anonymous analytics"
  ON public.site_events FOR INSERT TO anon, authenticated
  WITH CHECK (true);

DROP POLICY IF EXISTS "Dashboard can read anonymous analytics" ON public.site_events;

-- Only authenticated admins should be able to read the aggregate activity log.
CREATE POLICY "Dashboard can read anonymous analytics"
  ON public.site_events FOR SELECT TO authenticated
  USING (auth.uid() IS NOT NULL);
