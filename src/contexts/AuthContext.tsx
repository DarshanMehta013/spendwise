import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { getOwnProfile } from '@/services/profileService';
import type { UserProfile } from '@/types';

export interface AuthActionResult {
  error: string | null;
  needsEmailVerification?: boolean;
}

export interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  session: Session | null;
  isLoading: boolean;
  isConfigured: boolean;
  login: (email: string, password: string) => Promise<AuthActionResult>;
  signup: (params: {
    fullName: string;
    email: string;
    password: string;
  }) => Promise<AuthActionResult>;
  loginWithGoogle: () => Promise<AuthActionResult>;
  logout: () => Promise<AuthActionResult>;
  resetPassword: (email: string) => Promise<AuthActionResult>;
  updatePassword: (newPassword: string) => Promise<AuthActionResult>;
  resendVerificationEmail: (email: string) => Promise<AuthActionResult>;
  refreshProfile: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

const NOT_CONFIGURED_ERROR =
  'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to your .env file.';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(isSupabaseConfigured);

  useEffect(() => {
    if (!supabase) {
      setIsLoading(false);
      return;
    }

    const client = supabase;
    let isMounted = true;

    const initializeSession = async () => {
      const { data, error } = await client.auth.getSession();
      if (!isMounted) return;
      if (!error) {
        setSession(data.session);
        setUser(data.session?.user ?? null);
      }
      setIsLoading(false);
    };

    void initializeSession();

    const {
      data: { subscription },
    } = client.auth.onAuthStateChange((_event, nextSession) => {
      if (!isMounted) return;
      setSession(nextSession);
      setUser(nextSession?.user ?? null);
      setIsLoading(false);
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const refreshProfile = useCallback(async () => {
    if (!user) {
      setProfile(null);
      return;
    }
    const result = await getOwnProfile(user.id);
    if (!result.error) {
      setProfile(result.data);
    }
  }, [user]);

  useEffect(() => {
    if (!user || !supabase) {
      setProfile(null);
      return;
    }

    let active = true;
    const loadProfile = async () => {
      const result = await getOwnProfile(user.id);
      if (active && !result.error) {
        setProfile(result.data);
      }
    };
    void loadProfile();

    return () => {
      active = false;
    };
  }, [user]);

  const login = useCallback(
    async (email: string, password: string): Promise<AuthActionResult> => {
      if (!supabase) return { error: NOT_CONFIGURED_ERROR };

      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        return { error: error.message };
      }

      return { error: null };
    },
    [],
  );

  const signup = useCallback(
    async ({
      fullName,
      email,
      password,
    }: {
      fullName: string;
      email: string;
      password: string;
    }): Promise<AuthActionResult> => {
      if (!supabase) return { error: NOT_CONFIGURED_ERROR };

      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: fullName },
          emailRedirectTo: `${window.location.origin}/dashboard`,
        },
      });

      if (error) {
        return { error: error.message };
      }

      const needsEmailVerification = Boolean(data.user && !data.session);
      return { error: null, needsEmailVerification };
    },
    [],
  );

  const loginWithGoogle = useCallback(async (): Promise<AuthActionResult> => {
    if (!supabase) return { error: NOT_CONFIGURED_ERROR };

    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/dashboard`,
      },
    });

    if (error) {
      return { error: error.message };
    }

    return { error: null };
  }, []);

  const logout = useCallback(async (): Promise<AuthActionResult> => {
    if (!supabase) return { error: NOT_CONFIGURED_ERROR };

    const { error } = await supabase.auth.signOut();
    if (error) {
      await supabase.auth.signOut({ scope: 'local' });
    }

    setSession(null);
    setUser(null);
    setProfile(null);
    return { error: error ? error.message : null };
  }, []);

  const resetPassword = useCallback(
    async (email: string): Promise<AuthActionResult> => {
      if (!supabase) return { error: NOT_CONFIGURED_ERROR };

      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`,
      });

      if (error) {
        return { error: error.message };
      }

      return { error: null };
    },
    [],
  );

  const updatePassword = useCallback(
    async (newPassword: string): Promise<AuthActionResult> => {
      if (!supabase) return { error: NOT_CONFIGURED_ERROR };

      const { error } = await supabase.auth.updateUser({
        password: newPassword,
      });

      if (error) {
        return { error: error.message };
      }

      return { error: null };
    },
    [],
  );

  const resendVerificationEmail = useCallback(
    async (email: string): Promise<AuthActionResult> => {
      if (!supabase) return { error: NOT_CONFIGURED_ERROR };

      const { error } = await supabase.auth.resend({
        type: 'signup',
        email,
        options: {
          emailRedirectTo: `${window.location.origin}/dashboard`,
        },
      });

      if (error) {
        return { error: error.message };
      }

      return { error: null };
    },
    [],
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      profile,
      session,
      isLoading,
      isConfigured: isSupabaseConfigured,
      login,
      signup,
      loginWithGoogle,
      logout,
      resetPassword,
      updatePassword,
      resendVerificationEmail,
      refreshProfile,
    }),
    [
      user,
      profile,
      session,
      isLoading,
      login,
      signup,
      loginWithGoogle,
      logout,
      resetPassword,
      updatePassword,
      resendVerificationEmail,
      refreshProfile,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
