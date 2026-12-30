import { createClient } from '@supabase/supabase-js';

/**
 * Checks whether the required public Supabase environment variables are set.
 * Note: We intentionally use SUPABASE_ANON_KEY with the user's verified JWT
 * so PostgreSQL Row Level Security (RLS) is strictly enforced on every query.
 */
export function isSupabaseConfigured() {
  return Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_ANON_KEY);
}

/**
 * Creates a user-scoped Supabase client using the caller's Bearer JWT token.
 * Every database operation made through this client executes as that user
 * under PostgreSQL Row Level Security policies.
 */
export function createUserSupabaseClient(accessToken) {
  if (!isSupabaseConfigured()) {
    const error = new Error(
      'Supabase is not configured on the server. Set SUPABASE_URL and SUPABASE_ANON_KEY environment variables.'
    );
    error.statusCode = 503;
    throw error;
  }

  return createClient(process.env.SUPABASE_URL, process.env.SUPABASE_ANON_KEY, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
    global: {
      headers: accessToken
        ? {
            Authorization: `Bearer ${accessToken}`,
          }
        : {},
    },
  });
}
