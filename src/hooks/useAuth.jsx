
import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useRef,
} from 'react';
import { supabase } from '@/lib/supabase';
import {
  DEFAULT_THEME,
  DEFAULT_ACCENT_COLOR,
  setGlobalAppearance,
} from '@/hooks/useTheme';

const AuthContext = createContext(null);

function applyUserAppearance(profile) {
  const theme =
    profile?.theme_preference === 'dark' ? 'dark' : DEFAULT_THEME;

  const accent =
    typeof profile?.accent_color === 'string' &&
    /^#[0-9a-fA-F]{6}$/.test(profile.accent_color)
      ? profile.accent_color.toUpperCase()
      : DEFAULT_ACCENT_COLOR;

  setGlobalAppearance(theme, accent);
}

function resetAppearance() {
  setGlobalAppearance(DEFAULT_THEME, DEFAULT_ACCENT_COLOR);
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  // Prevent old profile requests from overwriting the current user's theme.
  const profileRequestId = useRef(0);
  const activeUserId = useRef(null);
  const authEventVersion = useRef(0);

  const fetchProfile = useCallback(async (userId) => {
    const requestId = ++profileRequestId.current;

    if (!userId) {
      activeUserId.current = null;
      setProfile(null);
      resetAppearance();
      return;
    }

    activeUserId.current = userId;

    const { data, error } = await supabase
      .from('profiles')
      .select(
        'id, full_name, avatar_url, theme_preference, accent_color, created_at, updated_at'
      )
      .eq('id', userId)
      .maybeSingle();

    // Ignore outdated responses.
    if (
      requestId !== profileRequestId.current ||
      activeUserId.current !== userId
    ) {
      return;
    }

    if (error) {
      console.error('[auth] Failed to fetch profile:', error.message);
      setProfile(null);
      resetAppearance();
      return;
    }

    setProfile(data);
    applyUserAppearance(data);
  }, []);

  useEffect(() => {
    let mounted = true;

    const initialAuthVersion = authEventVersion.current;

    // Restore the existing session.
    const restoreSession = async () => {
      const { data, error } = await supabase.auth.getSession();

      if (!mounted) return;

      // An auth event happened while session restoration was running.
      // Let that newer event determine the active user.
      if (authEventVersion.current !== initialAuthVersion) return;

      if (error) {
        console.error('[auth] Session restore error:', error.message);
      }

      const currentSession = data?.session ?? null;

      setSession(currentSession);
      setUser(currentSession?.user ?? null);

      await fetchProfile(currentSession?.user?.id ?? null);

      if (mounted) {
        setLoading(false);
      }
    };

    restoreSession();

    // Listen for login, logout and account changes.
    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, newSession) => {
        if (!mounted) return;

        authEventVersion.current += 1;

        const nextUser = newSession?.user ?? null;
        const nextUserId = nextUser?.id ?? null;

        setSession(newSession);
        setUser(nextUser);

        // Immediately clear the previous account's appearance.
        if (activeUserId.current !== nextUserId) {
          setProfile(null);
          resetAppearance();
        }

        // Load only the latest account's profile.
        void fetchProfile(nextUserId);

        setLoading(false);
      }
    );

    return () => {
      mounted = false;
      profileRequestId.current += 1;
      listener.subscription.unsubscribe();
    };
  }, [fetchProfile]);

  const refreshProfile = useCallback(async () => {
    if (user?.id) {
      await fetchProfile(user.id);
    }
  }, [user, fetchProfile]);

  const signIn = useCallback(async (email, password) => {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) throw error;
    return data;
  }, []);

  const signUp = useCallback(async (email, password, fullName) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: fullName },
      },
    });

    if (error) throw error;
    return data;
  }, []);

  const signOut = useCallback(async () => {
    const { error } = await supabase.auth.signOut();

    if (error) throw error;

    profileRequestId.current += 1;
    activeUserId.current = null;

    setSession(null);
    setUser(null);
    setProfile(null);
    resetAppearance();
  }, []);

  const resetPassword = useCallback(async (email) => {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });

    if (error) throw error;
  }, []);

  const signInWithOAuth = useCallback(async (provider) => {
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    });

    if (error) throw error;

    if (data?.url) {
      window.location.assign(data.url);
    }
  }, []);

  const value = {
    user,
    session,
    profile,
    loading,
    signIn,
    signUp,
    signOut,
    resetPassword,
    signInWithOAuth,
    refreshProfile,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);

  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }

  return ctx;
}
