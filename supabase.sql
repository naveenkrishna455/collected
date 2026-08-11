-- Run this once in your Supabase project's SQL editor (Supabase dashboard
-- → SQL Editor → New query → paste → Run).

create table if not exists contacts (
  id uuid primary key default gen_random_uuid(),
  name text,
  title text,
  company text,
  email text,
  phone text,
  address text,
  raw_text text,
  enrichment jsonb,
  created_at timestamptz not null default now()
);

-- This app talks to Supabase using the service role key from a server-only
-- API route, so it bypasses Row Level Security entirely — no RLS policies
-- are required for this single-user demo. If you later expose this table
-- to client-side/browser requests, enable RLS and add policies first.
