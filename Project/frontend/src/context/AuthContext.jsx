import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { isSupabaseConfigured, supabase } from '../services/supabaseClient.js';
import { api } from '../services/api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState(null);

  // Loads the user's profile from our Express backend (PostgreSQL)
  const syncProfile = useCallback(async (activeSession) => {
    if (!activeSession?.user) {
      setProfile(null);
      return;
    }

    const fallback = {
      id: activeSession.user.id,
      phone: activeSession.user.user_metadata?.phone || activeSession.user.phone || null,
      age: activeSession.user.user_metadata?.age ?? null,
      full_name:
        activeSession.user.user_metadata?.full_name ||
        activeSession.user.user_metadata?.name ||
        'Friend',
    };

    setProfile(fallback);

    try {
      const res = await api.getMe();
      if (res?.data) setProfile(res.data);
    } catch {
      setProfile(fallback);
    }
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setLoading(false);
      return;
    }

    let mounted = true;

    // Restore persistent session across page refreshes
    supabase.auth.getSession().then(async ({ data: { session: initialSession }, error }) => {
      if (!mounted) return;
      if (error) setAuthError(error.message);
      setSession(initialSession);
      await syncProfile(initialSession);
      if (mounted) setLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_event, newSession) => {
      if (!mounted) return;
      setSession(newSession);
      await syncProfile(newSession);
      setLoading(false);
    });

    return () => {
      mounted = false;
      subscription?.unsubscribe();
    };
  }, [syncProfile]);

  /**
   * Signs the user in using Supabase Anonymous Authentication
   * and saves their Full Name, Phone Number, and Age to `public.profiles`.
   */
  const loginWithProfile = useCallback(async ({ fullName, phone, age }) => {
    setAuthError(null);
    if (!isSupabaseConfigured || !supabase) {
      const msg = 'Supabase is not configured yet. Please check your environment variables.';
      setAuthError(msg);
      throw new Error(msg);
    }

    const { data, error } = await supabase.auth.signInAnonymously({
      options: {
        data: {
          full_name: fullName.trim(),
          phone,
          age: Number(age),
        },
      },
    });

    if (error) {
      const friendly = /anonymous/i.test(error.message)
        ? 'Anonymous sign-ins are disabled in Supabase. Please turn ON "Allow anonymous sign-ins" in Supabase Authentication settings.'
        : error.message;
      setAuthError(friendly);
      throw new Error(friendly);
    }

    if (data?.session) {
      setSession(data.session);
      try {
        const res = await api.updateProfile({
          full_name: fullName.trim(),
          phone,
          age: Number(age),
        });
        if (res?.data) setProfile(res.data);
      } catch {
        await syncProfile(data.session);
      }
    }

    return data;
  }, [syncProfile]);

  const signOut = useCallback(async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    setSession(null);
    setProfile(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        session,
        user: profile || session?.user || null,
        loading,
        authError,
        isConfigured: isSupabaseConfigured,
        loginWithProfile,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
