import { createUserSupabaseClient, isSupabaseConfigured } from '../utils/supabase.js';

/**
 * Express authentication middleware.
 *
 * How it works:
 * 1. Reads the Bearer JWT from the Authorization header.
 * 2. Creates a user-scoped Supabase client using the anon key + JWT.
 * 3. Calls supabase.auth.getUser(token) to verify the token with Supabase Auth.
 * 4. Attaches `req.user` and `req.supabase` so every controller query runs
 *    under PostgreSQL Row Level Security (RLS) as that authenticated user.
 */
export async function requireAuth(req, res, next) {
  try {
    if (!isSupabaseConfigured()) {
      return res.status(503).json({
        success: false,
        error:
          'Backend is not connected to Supabase yet. Configure SUPABASE_URL and SUPABASE_ANON_KEY environment variables.',
      });
    }

    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        error: 'Authentication required. Missing Bearer access token.',
      });
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      return res.status(401).json({
        success: false,
        error: 'Authentication required. Empty access token.',
      });
    }

    const supabase = createUserSupabaseClient(token);
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser(token);

    if (error || !user) {
      return res.status(401).json({
        success: false,
        error: 'Invalid or expired session. Please sign in again.',
      });
    }

    req.user = user;
    req.supabase = supabase;
    next();
  } catch (err) {
    next(err);
  }
}
