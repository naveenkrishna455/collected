import { createClient } from "@supabase/supabase-js";

/**
 * Server-only client using the service role key so this single-user demo
 * can read/write freely without setting up Row Level Security policies.
 * Never import this file from a "use client" component.
 */
export function getSupabaseServerClient() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error("SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY are not set in your environment variables.");
  }
  return createClient(url, key, {
    auth: { persistSession: false },
  });
}

export type Contact = {
  id: string;
  name: string | null;
  title: string | null;
  company: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
  raw_text: string | null;
  enrichment: { tag: string; note: string } | null;
  created_at: string;
};
