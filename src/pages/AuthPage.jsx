import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Sparkles,
  Mail,
  Lock,
  User,
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  KeyRound,
  Palette,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { THEMES } from '../data/catalog';

export default function AuthPage() {
  const {
    isConfigured,
    recoveryMode,
    urlAuthError,
    clearUrlAuthError,
    signIn,
    signUp,
    resetPassword,
    updatePassword,
    resendConfirmation,
  } = useAuth();

  const [mode, setMode] = useState(recoveryMode ? 'recovery' : 'login'); // 'login' | 'signup' | 'confirm' | 'forgot' | 'recovery'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [pendingEmail, setPendingEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(urlAuthError || '');
  const [notice, setNotice] = useState('');
  const [activeTheme, setActiveTheme] = useState(
    () => document.documentElement.getAttribute('data-theme') || 'midnight-anime'
  );

  const effectiveMode = recoveryMode ? 'recovery' : mode;

  const switchTheme = (themeId) => {
    setActiveTheme(themeId);
    document.documentElement.setAttribute('data-theme', themeId);
  };

  const switchMode = (next) => {
    setMode(next);
    setError('');
    setNotice('');
    clearUrlAuthError();
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setBusy(true);
    try {
      await signIn({ email, password });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleSignup = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');
    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setBusy(true);
    try {
      const res = await signUp({ email, password, displayName });
      if (res.needsConfirmation) {
        setPendingEmail(email.trim());
        setMode('confirm');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleForgot = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setBusy(true);
    try {
      await resetPassword(email);
      setNotice('Password reset link sent! Check your email inbox.');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleRecovery = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');
    if (password.length < 6) {
      setError('New password must be at least 6 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setBusy(true);
    try {
      await updatePassword(password);
      setNotice('Password updated! Redirecting to your universe...');
      setMode('login');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleResend = async () => {
    if (!pendingEmail) return;
    setError('');
    setNotice('');
    setBusy(true);
    try {
      await resendConfirmation(pendingEmail);
      setNotice('Confirmation email resent! Please check your inbox.');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px 16px',
        position: 'relative',
        zIndex: 1,
      }}
    >
      {/* Theme Switcher Pill */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'center',
          gap: 6,
          marginBottom: 20,
        }}
      >
        {THEMES.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => switchTheme(t.id)}
            style={{
              padding: '5px 10px',
              borderRadius: 999,
              fontSize: '0.75rem',
              fontWeight: 600,
              background: activeTheme === t.id ? 'var(--accent-soft)' : 'var(--bg-surface)',
              border: `1px solid ${activeTheme === t.id ? 'var(--accent-primary)' : 'var(--border-subtle)'}`,
              color: activeTheme === t.id ? 'var(--text-primary)' : 'var(--text-secondary)',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
            }}
          >
            <Palette size={11} color={t.previewColors[1]} />
            {t.name}
          </button>
        ))}
      </div>

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-card"
        style={{
          maxWidth: 440,
          width: '100%',
          padding: '34px 30px',
        }}
      >
        {/* Brand Header */}
        <div style={{ textAlign: 'center', marginBottom: 24 }}>
          <div
            style={{
              width: 56,
              height: 56,
              margin: '0 auto 14px',
              borderRadius: 16,
              background: 'var(--accent-gradient)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: 'var(--accent-glow)',
            }}
          >
            <Sparkles size={26} color="#fff" />
          </div>
          <h1 className="font-display" style={{ fontSize: '1.65rem', fontWeight: 800 }}>
            DAILYDO
          </h1>
          <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
            Your Personal Cloud Universe
          </p>
        </div>

        {!isConfigured && (
          <div
            role="alert"
            style={{
              padding: 12,
              borderRadius: 12,
              background: 'rgba(251, 191, 36, 0.14)',
              border: '1px solid rgba(251, 191, 36, 0.35)',
              color: 'var(--warning)',
              fontSize: '0.82rem',
              marginBottom: 16,
            }}
          >
            Supabase credentials are not configured yet. Add <code>VITE_SUPABASE_URL</code> and{' '}
            <code>VITE_SUPABASE_ANON_KEY</code> to your <code>.env</code> file.
          </div>
        )}

        {(error || urlAuthError) && (
          <div
            role="alert"
            style={{
              padding: '10px 12px',
              borderRadius: 12,
              background: 'rgba(248, 113, 113, 0.14)',
              border: '1px solid rgba(248, 113, 113, 0.35)',
              color: 'var(--danger)',
              fontSize: '0.83rem',
              marginBottom: 16,
              display: 'flex',
              alignItems: 'flex-start',
              gap: 8,
            }}
          >
            <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
            <span>{error || urlAuthError}</span>
          </div>
        )}

        {notice && (
          <div
            style={{
              padding: '10px 12px',
              borderRadius: 12,
              background: 'rgba(52, 211, 153, 0.14)',
              border: '1px solid rgba(52, 211, 153, 0.35)',
              color: 'var(--success)',
              fontSize: '0.83rem',
              marginBottom: 16,
              display: 'flex',
              alignItems: 'flex-start',
              gap: 8,
            }}
          >
            <CheckCircle2 size={16} style={{ flexShrink: 0, marginTop: 2 }} />
            <span>{notice}</span>
          </div>
        )}

        <AnimatePresence mode="wait">
          {effectiveMode === 'login' && (
            <motion.form
              key="login"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onSubmit={handleLogin}
              style={{ display: 'flex', flexDirection: 'column', gap: 14 }}
            >
              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: 5 }}>Email</label>
                <div style={{ position: 'relative' }}>
                  <Mail size={15} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                  <input
                    type="email"
                    required
                    className="input-field"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    style={{ paddingLeft: 36 }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: 5 }}>Password</label>
                <div style={{ position: 'relative' }}>
                  <Lock size={15} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                  <input
                    type="password"
                    required
                    className="input-field"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    style={{ paddingLeft: 36 }}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  onClick={() => switchMode('forgot')}
                  style={{ fontSize: '0.8rem', color: 'var(--accent-secondary)', fontWeight: 600 }}
                >
                  Forgot password?
                </button>
              </div>

              <button type="submit" className="btn-primary" disabled={busy || !isConfigured} style={{ width: '100%', padding: '12px' }}>
                {busy ? 'Signing in...' : 'Sign In'}
                <ArrowRight size={16} />
              </button>

              <p style={{ textAlign: 'center', fontSize: '0.84rem', color: 'var(--text-secondary)', marginTop: 4 }}>
                New to DAILYDO?{' '}
                <button type="button" onClick={() => switchMode('signup')} style={{ color: 'var(--accent-primary)', fontWeight: 700 }}>
                  Create an account
                </button>
              </p>
            </motion.form>
          )}

          {effectiveMode === 'signup' && (
            <motion.form
              key="signup"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onSubmit={handleSignup}
              style={{ display: 'flex', flexDirection: 'column', gap: 14 }}
            >
              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: 5 }}>Name (optional)</label>
                <div style={{ position: 'relative' }}>
                  <User size={15} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                  <input
                    type="text"
                    className="input-field"
                    placeholder="What should we call you?"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    style={{ paddingLeft: 36 }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: 5 }}>Email</label>
                <div style={{ position: 'relative' }}>
                  <Mail size={15} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                  <input
                    type="email"
                    required
                    className="input-field"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    style={{ paddingLeft: 36 }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: 5 }}>Password</label>
                <div style={{ position: 'relative' }}>
                  <Lock size={15} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                  <input
                    type="password"
                    required
                    minLength={6}
                    className="input-field"
                    placeholder="At least 6 characters"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    style={{ paddingLeft: 36 }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: 5 }}>Confirm Password</label>
                <div style={{ position: 'relative' }}>
                  <Lock size={15} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                  <input
                    type="password"
                    required
                    className="input-field"
                    placeholder="Repeat password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    style={{ paddingLeft: 36 }}
                  />
                </div>
              </div>

              <button type="submit" className="btn-primary" disabled={busy || !isConfigured} style={{ width: '100%', padding: '12px' }}>
                {busy ? 'Creating account...' : 'Create Account'}
                <ArrowRight size={16} />
              </button>

              <p style={{ textAlign: 'center', fontSize: '0.84rem', color: 'var(--text-secondary)', marginTop: 4 }}>
                Already have an account?{' '}
                <button type="button" onClick={() => switchMode('login')} style={{ color: 'var(--accent-primary)', fontWeight: 700 }}>
                  Sign In
                </button>
              </p>
            </motion.form>
          )}

          {effectiveMode === 'confirm' && (
            <motion.div
              key="confirm"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 14 }}
            >
              <Mail size={40} color="var(--accent-secondary)" style={{ margin: '0 auto' }} />
              <h2 className="font-display" style={{ fontSize: '1.25rem', fontWeight: 700 }}>
                Confirm Your Email
              </h2>
              <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                We sent a confirmation link to <strong>{pendingEmail}</strong>. Click the link in your inbox to activate your universe.
              </p>
              <button type="button" className="btn-secondary" onClick={handleResend} disabled={busy}>
                <RefreshCw size={15} /> {busy ? 'Sending...' : 'Resend Confirmation Email'}
              </button>
              <button type="button" className="btn-ghost" onClick={() => switchMode('login')}>
                Back to Sign In
              </button>
            </motion.div>
          )}

          {effectiveMode === 'forgot' && (
            <motion.form
              key="forgot"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onSubmit={handleForgot}
              style={{ display: 'flex', flexDirection: 'column', gap: 14 }}
            >
              <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                Enter your email address and we&apos;ll send you a link to reset your password.
              </p>
              <input
                type="email"
                required
                className="input-field"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              <button type="submit" className="btn-primary" disabled={busy || !isConfigured}>
                <KeyRound size={16} /> {busy ? 'Sending...' : 'Send Reset Link'}
              </button>
              <button type="button" className="btn-ghost" onClick={() => switchMode('login')}>
                Back to Sign In
              </button>
            </motion.form>
          )}

          {effectiveMode === 'recovery' && (
            <motion.form
              key="recovery"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onSubmit={handleRecovery}
              style={{ display: 'flex', flexDirection: 'column', gap: 14 }}
            >
              <h2 className="font-display" style={{ fontSize: '1.15rem', fontWeight: 700 }}>
                Set New Password
              </h2>
              <input
                type="password"
                required
                minLength={6}
                className="input-field"
                placeholder="New password (min 6 chars)"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <input
                type="password"
                required
                className="input-field"
                placeholder="Confirm new password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
              <button type="submit" className="btn-primary" disabled={busy}>
                {busy ? 'Updating...' : 'Update Password'}
              </button>
            </motion.form>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
