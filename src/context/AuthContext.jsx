import React, { createContext, useContext, useEffect, useState } from 'react';
import { isSupabaseConfigured, supabase } from '../lib/supabaseClient';

const AuthContext = createContext(null);

function formatAuthError(err) {
  if (!err) return 'An unexpected authentication error occurred.';
  const msg = err.message || String(err);
  const lower = msg.toLowerCase();

  if (lower.includes('invalid login credentials')) {
    return 'Invalid email or password. Please check your credentials and try again.';
  }
  if (lower.includes('email not confirmed')) {
    return 'Your email is not confirmed yet. Please check your inbox or resend the confirmation link.';
  }
  if (lower.includes('user already registered') || lower.includes('already been registered')) {
    return 'An account with this email already exists. Try signing in or resetting your password.';
  }
  if (lower.includes('expired') || lower.includes('otp_expired')) {
    return 'This confirmation or reset link has expired. Please request a new one.';
  }
  if (lower.includes('failed to fetch') || lower.includes('network')) {
    return 'Network error: unable to reach authentication servers. Check your internet connection.';
  }
  if (lower.includes('password should be at least')) {
    return 'Password must be at least 6 characters long.';
  }
  return msg;
}

function getRedirectUrl() {
  if (typeof window === 'undefined') return undefined;
  return window.location.origin;
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [recoveryMode, setRecoveryMode] = useState(false);
  const [urlAuthError, setUrlAuthError] = useState('');

  useEffect(() => {
    // Check URL hash/query for Supabase redirect errors (e.g. expired confirmation link)
    if (typeof window !== 'undefined') {
      const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
      const queryParams = new URLSearchParams(window.location.search);
      const errDesc = hashParams.get('error_description') || queryParams.get('error_description');
      const errCode = hashParams.get('error_code') || queryParams.get('error_code');
      if (errDesc || errCode) {
        setUrlAuthError(formatAuthError({ message: errDesc || errCode }));
        window.history.replaceState({}, document.title, window.location.pathname);
      }
    }

    if (!isSupabaseConfigured || !supabase) {
      setLoading(false);
      return;
    }

    let mounted = true;
    supabase.auth
      .getSession()
      .then(({ data, error }) => {
        if (!mounted) return;
        if (error) {
          setUrlAuthError(formatAuthError(error));
        }
        setSession(data?.session || null);
        setUser(data?.session?.user || null);
        setLoading(false);
      })
      .catch((err) => {
        if (!mounted) return;
        setUrlAuthError(formatAuthError(err));
        setLoading(false);
      });

    const { data: listener } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!mounted) return;
      setSession(nextSession || null);
      setUser(nextSession?.user || null);
      if (event === 'PASSWORD_RECOVERY') {
        setRecoveryMode(true);
      } else if (event === 'SIGNED_OUT') {
        setRecoveryMode(false);
      }
      setLoading(false);
    });

    return () => {
      mounted = false;
      listener?.subscription?.unsubscribe();
    };
  }, []);

  const signUp = async ({ email, password, displayName = '' }) => {
    if (!supabase) throw new Error('Supabase is not configured.');
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        emailRedirectTo: getRedirectUrl(),
        data: displayName.trim() ? { display_name: displayName.trim() } : undefined,
      },
    });
    if (error) {
      throw new Error(formatAuthError(error));
    }
    // Supabase returns empty identities array when email already exists with confirmation enabled
    if (data?.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
      throw new Error('An account with this email already exists. Try signing in or resetting your password.');
    }
    const needsConfirmation = Boolean(data?.user && !data?.session);
    return { user: data.user, session: data.session, needsConfirmation };
  };

  const signIn = async ({ email, password }) => {
    if (!supabase) throw new Error('Supabase is not configured.');
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error) {
      throw new Error(formatAuthError(error));
    }
    return data;
  };

  const signOut = async () => {
    if (!supabase) return;
    const { error } = await supabase.auth.signOut();
    if (error) {
      throw new Error(formatAuthError(error));
    }
  };

  const resetPassword = async (email) => {
    if (!supabase) throw new Error('Supabase is not configured.');
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: getRedirectUrl(),
    });
    if (error) {
      throw new Error(formatAuthError(error));
    }
  };

  const updatePassword = async (newPassword) => {
    if (!supabase) throw new Error('Supabase is not configured.');
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) {
      throw new Error(formatAuthError(error));
    }
    setRecoveryMode(false);
  };

  const resendConfirmation = async (email) => {
    if (!supabase) throw new Error('Supabase is not configured.');
    const { error } = await supabase.auth.resend({
      type: 'signup',
      email: email.trim(),
      options: {
        emailRedirectTo: getRedirectUrl(),
      },
    });
    if (error) {
      throw new Error(formatAuthError(error));
    }
  };

  const value = {
    session,
    user,
    loading,
    recoveryMode,
    urlAuthError,
    clearUrlAuthError: () => setUrlAuthError(''),
    isConfigured: isSupabaseConfigured,
    signUp,
    signIn,
    signOut,
    resetPassword,
    updatePassword,
    resendConfirmation,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
