import { createClient, type SupabaseClient } from '@supabase/supabase-js';

// These are the public Supabase project settings. The publishable key is designed
// for browser use; never place a service-role key in this file.
const defaultSupabaseUrl = 'https://luajvjlqnevsuwqcfpwa.supabase.co';
const defaultSupabasePublishableKey = 'sb_publishable_kKp3X5T88vBHPumdSczCow_h2o6xASY';

const supabaseUrl =
  (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() || defaultSupabaseUrl;
const supabaseAnonKey =
  (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() ||
  defaultSupabasePublishableKey;

let clientInstance: SupabaseClient | null = null;

export function isSupabaseConfigured(): boolean {
  return Boolean(supabaseUrl && supabaseAnonKey);
}

export function getSupabaseClient(): SupabaseClient | null {
  if (!isSupabaseConfigured()) {
    return null;
  }
  if (!clientInstance) {
    clientInstance = createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
      },
    });
  }
  return clientInstance;
}
