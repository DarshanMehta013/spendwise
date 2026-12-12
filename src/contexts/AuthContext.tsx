import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { clearUserOfflineData, getSyncMeta, setSyncMeta } from '@/lib/idb/db';
import { getCachedProfile } from '@/lib/idb/profileStore';
import { SYNC_META_KEYS } from '@/lib/idb/schema';
import { clearSwUserCaches } from '@/lib/pwa/swRegistration';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { getOwnProfile } from '@/services/profileService';
import { isNetworkError } from '@/services/transactionService';
import type { UserProfile } from '@/types';
import type { LastUserSnapshot, StoredAuthSession } from '@/types/pwa';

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

function isNavigatorOnline(): boolean {
  return typeof navigator === 'undefined' ? true : navigator.onLine;
}

function getSupabaseEnv(): { supabaseUrl: string; anonKey: string } {
  return {
    supabaseUrl: import.meta.env.VITE_SUPABASE_URL?.trim() ?? '',
    anonKey: import.meta.env.VITE_SUPABASE_ANON_KEY?.trim() ?? '',
  };
}

function buildOfflineUser(
  userId: string,
  email: string,
  fullName: string | null,
  avatarUrl: string | null,
): User {
  return {
    id: userId,
    app_metadata: {},
    user_metadata: {
      full_name: fullName ?? undefined,
      avatar_url: avatarUrl ?? undefined,
    },
    aud: 'authenticated',
    created_at: new Date(0).toISOString(),
    email,
  };
}

function readLocalStorageSupabaseSession(): Session | null {
  if (typeof window === 'undefined') return null;
  try {
    const { supabaseUrl } = getSupabaseEnv();
    let candidateKeys: string[] = [];

    if (supabaseUrl) {
      try {
        const projectRef = new URL(supabaseUrl).hostname.split('.')[0];
        if (projectRef) {
          candidateKeys.push(`sb-${projectRef}-auth-token`);
        }
      } catch {
        // Ignore malformed URL
      }
    }

    for (let i = 0; i < window.localStorage.length; i += 1) {
      const key = window.localStorage.key(i);
      if (key && /^sb-.*-auth-token$/.test(key) && !candidateKeys.includes(key)) {
        candidateKeys.push(key);
      }
    }

    for (const key of candidateKeys) {
      const raw = window.localStorage.getItem(key);
      if (!raw) continue;
      const parsed = JSON.parse(raw) as Partial<Session> | null;
      if (parsed && parsed.user && parsed.user.id && parsed.access_token) {
        return parsed as Session;
      }
    }
  } catch {
    // Ignore storage read errors
  }
  return null;
}

async function persistActiveSession(
  nextSession: Session,
  existingProfile?: UserProfile | null,
): Promise<void> {
  try {
    const { supabaseUrl, anonKey } = getSupabaseEnv();
    const authSession: StoredAuthSession = {
      supabaseUrl,
      anonKey,
      accessToken: nextSession.access_token,
      userId: nextSession.user.id,
      email: nextSession.user.email ?? '',
      expiresAt: nextSession.expires_at ?? Math.floor(Date.now() / 1000) + 3600,
    };

    const fullName =
      existingProfile?.fullName ??
      (nextSession.user.user_metadata?.full_name as string | undefined) ??
      null;
    const avatarUrl =
      existingProfile?.avatarUrl ??
      (nextSession.user.user_metadata?.avatar_url as string | undefined) ??
      null;

    const snapshot: LastUserSnapshot = {
      userId: nextSession.user.id,
      email: nextSession.user.email ?? '',
      fullName,
      avatarUrl,
      cachedAt: Date.now(),
    };

    await Promise.all([
      setSyncMeta(SYNC_META_KEYS.authSession, authSession),
      setSyncMeta(SYNC_META_KEYS.lastUserSnapshot, snapshot),
    ]);
  } catch {
    // Ignore IDB persistence failures
  }
}

async function persistSnapshotFromProfile(nextProfile: UserProfile): Promise<void> {
  try {
    const snapshot: LastUserSnapshot = {
      userId: nextProfile.id,
      email: nextProfile.email,
      fullName: nextProfile.fullName,
      avatarUrl: nextProfile.avatarUrl,
      cachedAt: Date.now(),
    };
    await setSyncMeta(SYNC_META_KEYS.lastUserSnapshot, snapshot);
  } catch {
    // Ignore IDB persistence failures
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(isSupabaseConfigured);
  const isExplicitSignOutRef = useRef(false);
  const hasInitializedRef = useRef(false);

  useEffect(() => {
    if (!supabase) {
      hasInitializedRef.current = true;
      setIsLoading(false);
      return;
    }

    const client = supabase;
    let isMounted = true;
    hasInitializedRef.current = false;

    const restoreOfflineSession = async () => {
      try {
        const [snapshot, storedAuth] = await Promise.all([
          getSyncMeta<LastUserSnapshot>(SYNC_META_KEYS.lastUserSnapshot),
          getSyncMeta<StoredAuthSession>(SYNC_META_KEYS.authSession),
        ]);
        const localSession = readLocalStorageSupabaseSession();

        const userId =
          snapshot?.userId ?? storedAuth?.userId ?? localSession?.user?.id ?? null;

        if (!userId || !isMounted) {
          return;
        }

        const cachedProfile = await getCachedProfile(userId);
        if (!isMounted) return;

        if (localSession) {
          setSession(localSession);
          setUser(localSession.user);
          void persistActiveSession(localSession, cachedProfile);
        } else {
          const email =
            cachedProfile?.email ?? snapshot?.email ?? storedAuth?.email ?? '';
          const fullName = cachedProfile?.fullName ?? snapshot?.fullName ?? null;
          const avatarUrl =
            cachedProfile?.avatarUrl ?? snapshot?.avatarUrl ?? null;
          setUser(buildOfflineUser(userId, email, fullName, avatarUrl));
        }

        if (cachedProfile) {
          setProfile(cachedProfile);
        }
      } catch {
        // Ignore offline fallback failures
      }
    };

    const initializeSession = async () => {
      try {
        const { data, error } = await client.auth.getSession();
        if (!isMounted) return;

        if (!error && data.session) {
          setSession(data.session);
          setUser(data.session.user);
          void persistActiveSession(data.session);
          return;
        }

        if (!isNavigatorOnline() || (error && isNetworkError(error))) {
          await restoreOfflineSession();
        }
      } catch (err) {
        if (!isMounted) return;
        if (!isNavigatorOnline() || isNetworkError(err)) {
          await restoreOfflineSession();
        }
      } finally {
        hasInitializedRef.current = true;
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    void initializeSession();

    const {
      data: { subscription },
    } = client.auth.onAuthStateChange((event, nextSession) => {
      if (!isMounted) return;

      if (nextSession) {
        setSession(nextSession);
        setUser(nextSession.user);
        setIsLoading(false);
        void persistActiveSession(nextSession);
        return;
      }

      if (isExplicitSignOutRef.current) {
        setSession(null);
        setUser(null);
        setProfile(null);
        setIsLoading(false);
        return;
      }

      if (!hasInitializedRef.current) {
        return;
      }

      if (!isNavigatorOnline() || event !== 'SIGNED_OUT') {
        setIsLoading(false);
        return;
      }

      setSession(null);
      setUser(null);
      setProfile(null);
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
    if (!result.error && result.data) {
      setProfile(result.data);
      void persistSnapshotFromProfile(result.data);
    }
  }, [user]);

  useEffect(() => {
    if (!user) {
      setProfile(null);
      return;
    }

    let active = true;
    const loadProfile = async () => {
      const result = await getOwnProfile(user.id);
      if (active && !result.error && result.data) {
        setProfile(result.data);
        void persistSnapshotFromProfile(result.data);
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

    isExplicitSignOutRef.current = true;
    let signOutError: string | null = null;

    try {
      const snapshot = await getSyncMeta<LastUserSnapshot>(
        SYNC_META_KEYS.lastUserSnapshot,
      ).catch(() => null);
      const currentUserId = user?.id ?? snapshot?.userId ?? null;

      try {
        const { error } = await supabase.auth.signOut();
        if (error) {
          const { error: localError } = await supabase.auth.signOut({
            scope: 'local',
          });
          if (localError && isNavigatorOnline() && !isNetworkError(error)) {
            signOutError = error.message;
          }
        }
      } catch (err) {
        await supabase.auth.signOut({ scope: 'local' }).catch(() => undefined);
        if (isNavigatorOnline() && !isNetworkError(err)) {
          signOutError =
            err instanceof Error ? err.message : 'Failed to sign out.';
        }
      }

      if (currentUserId) {
        await clearUserOfflineData(currentUserId).catch(() => undefined);
      }
      await clearSwUserCaches().catch(() => undefined);

      setSession(null);
      setUser(null);
      setProfile(null);
      return { error: signOutError };
    } finally {
      isExplicitSignOutRef.current = false;
    }
  }, [user]);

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
