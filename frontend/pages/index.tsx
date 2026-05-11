import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/router';
import { Mail, Lock, UserPlus, LogIn, AlertCircle } from 'lucide-react';
import { motion } from 'framer-motion';
import { api } from '../lib/api';
import InputField from '../components/auth/InputField';
import AuthButton from '../components/auth/AuthButton';
import AuthCard, { FormPanel } from '../components/auth/AuthCard';
import BrandPanel from '../components/auth/BrandPanel';

// ─── Validation ───────────────────────────────────────────────────────────────
function validateEmail(v: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? '' : 'Enter a valid email address.';
}
function validatePassword(v: string) {
  return v.length >= 8 ? '' : 'Password must be at least 8 characters.';
}
function validateConfirm(pw: string, confirm: string) {
  return pw === confirm ? '' : 'Passwords do not match.';
}

// ─── Page ─────────────────────────────────────────────────────────────────────
export default function AuthPage() {
  const router = useRouter();
  const [mode, setMode] = useState<'login' | 'signup'>('login');

  // Shared fields
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Field-level errors
  const [emailErr, setEmailErr] = useState('');
  const [passwordErr, setPasswordErr] = useState('');
  const [confirmErr, setConfirmErr] = useState('');

  // API-level error
  const [apiError, setApiError] = useState('');
  const [loading, setLoading] = useState(false);

  const emailRef = useRef<HTMLInputElement>(null);

  // Autofocus email on mount and mode switch
  useEffect(() => {
    emailRef.current?.focus();
  }, [mode]);

  function switchMode(next: 'login' | 'signup') {
    setMode(next);
    setApiError('');
    setEmailErr('');
    setPasswordErr('');
    setConfirmErr('');
  }

  // ── Validation on blur ──────────────────────────────────────────────────────
  function handleEmailBlur() {
    if (email) setEmailErr(validateEmail(email));
  }
  function handlePasswordBlur() {
    if (password) setPasswordErr(validatePassword(password));
  }
  function handleConfirmBlur() {
    if (confirmPassword) setConfirmErr(validateConfirm(password, confirmPassword));
  }

  // ── Submit ──────────────────────────────────────────────────────────────────
  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setApiError('');

    // Run all validations
    const eErr = validateEmail(email);
    const pErr = validatePassword(password);
    const cErr = mode === 'signup' ? validateConfirm(password, confirmPassword) : '';

    setEmailErr(eErr);
    setPasswordErr(pErr);
    if (mode === 'signup') setConfirmErr(cErr);

    if (eErr || pErr || cErr) return;

    setLoading(true);
    try {
      if (mode === 'login') {
        await api.login(email, password);
      } else {
        await api.signup(email, password);
      }
      router.push('/diagnose');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Something went wrong. Please try again.';
      // Map common backend messages to friendly copy
      setApiError(
        msg.toLowerCase().includes('already') ? 'An account with this email already exists.' :
        msg.toLowerCase().includes('invalid') || msg.toLowerCase().includes('incorrect') ? 'Incorrect email or password.' :
        msg.toLowerCase().includes('unauthorized') ? 'Incorrect email or password.' :
        msg
      );
    } finally {
      setLoading(false);
    }
  }

  // ── Render ──────────────────────────────────────────────────────────────────
  return (
    <div className="auth-page">
      {/* ── Left: brand panel (desktop only) ── */}
      <div className="auth-left">
        <BrandPanel />
      </div>

      {/* ── Right: auth card ── */}
      <div className="auth-right">
        <AuthCard>
          {/* Tab switcher */}
          <div className="auth-tabs" role="tablist" aria-label="Authentication mode">
            <button
              role="tab"
              aria-selected={mode === 'login'}
              aria-controls="auth-form-panel"
              onClick={() => switchMode('login')}
              className={`auth-tab ${mode === 'login' ? 'auth-tab--active' : ''}`}
            >
              <LogIn size={14} strokeWidth={2} aria-hidden="true" />
              Sign In
            </button>
            <button
              role="tab"
              aria-selected={mode === 'signup'}
              aria-controls="auth-form-panel"
              onClick={() => switchMode('signup')}
              className={`auth-tab ${mode === 'signup' ? 'auth-tab--active' : ''}`}
            >
              <UserPlus size={14} strokeWidth={2} aria-hidden="true" />
              Create Account
            </button>
          </div>

          {/* Form panel — animated on switch */}
          <div id="auth-form-panel" role="tabpanel">
            <FormPanel id={mode}>
              <form onSubmit={handleSubmit} noValidate>
                {/* API error banner */}
                {apiError && (
                  <motion.div
                    role="alert"
                    className="auth-api-error"
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.2 }}
                  >
                    <AlertCircle size={15} strokeWidth={2} aria-hidden="true" />
                    <span>{apiError}</span>
                  </motion.div>
                )}

                {/* Email */}
                <InputField
                  ref={emailRef}
                  id="email"
                  label="Email address"
                  type="email"
                  value={email}
                  onChange={(e) => { setEmail(e.target.value); if (emailErr) setEmailErr(''); }}
                  onBlur={handleEmailBlur}
                  error={emailErr}
                  icon={<Mail size={15} strokeWidth={2} />}
                  placeholder="you@example.com"
                  autoComplete="email"
                  required
                />

                {/* Password */}
                <InputField
                  id="password"
                  label="Password"
                  type="password"
                  value={password}
                  onChange={(e) => { setPassword(e.target.value); if (passwordErr) setPasswordErr(''); }}
                  onBlur={handlePasswordBlur}
                  error={passwordErr}
                  icon={<Lock size={15} strokeWidth={2} />}
                  placeholder="••••••••"
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  required
                />

                {/* Confirm password — signup only */}
                {mode === 'signup' && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.2 }}
                  >
                    <InputField
                      id="confirm-password"
                      label="Confirm password"
                      type="password"
                      value={confirmPassword}
                      onChange={(e) => { setConfirmPassword(e.target.value); if (confirmErr) setConfirmErr(''); }}
                      onBlur={handleConfirmBlur}
                      error={confirmErr}
                      icon={<Lock size={15} strokeWidth={2} />}
                      placeholder="••••••••"
                      autoComplete="new-password"
                      required
                    />
                  </motion.div>
                )}

                {/* Submit */}
                <AuthButton
                  loading={loading}
                  loadingText={mode === 'login' ? 'Signing in…' : 'Creating account…'}
                >
                  {mode === 'login' ? 'Sign in' : 'Create account'}
                </AuthButton>

                {/* Switch mode link */}
                <p className="auth-switch">
                  {mode === 'login' ? (
                    <>
                      Don&apos;t have an account?{' '}
                      <button type="button" onClick={() => switchMode('signup')} className="auth-switch-link">
                        Create one
                      </button>
                    </>
                  ) : (
                    <>
                      Already have an account?{' '}
                      <button type="button" onClick={() => switchMode('login')} className="auth-switch-link">
                        Sign in
                      </button>
                    </>
                  )}
                </p>
              </form>
            </FormPanel>
          </div>
        </AuthCard>

        {/* Mobile brand name */}
        <p className="auth-mobile-brand">DermaDx AI</p>
      </div>

      <style>{AUTH_STYLES}</style>
    </div>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const AUTH_STYLES = `
/* ── Layout ── */
.auth-page {
  min-height: 100vh;
  display: flex;
  background: #F9FAFB;
}

.auth-left {
  display: none;
  flex: 1;
  background: linear-gradient(145deg, #1e3a5f 0%, #0f2744 60%, #0a1f3d 100%);
  position: relative;
  overflow: hidden;
}

.auth-right {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 24px 16px;
  min-height: 100vh;
}

@media (min-width: 900px) {
  .auth-left { display: flex; max-width: 480px; }
  .auth-right { padding: 40px 48px; }
}

/* ── Brand panel ── */
.auth-brand {
  display: flex;
  flex-direction: column;
  justify-content: center;
  padding: 48px 48px;
  height: 100%;
  position: relative;
  z-index: 1;
}

.auth-brand-logo {
  width: 56px;
  height: 56px;
  background: rgba(255,255,255,0.12);
  border: 1px solid rgba(255,255,255,0.18);
  border-radius: 14px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  margin-bottom: 32px;
  backdrop-filter: blur(8px);
}

.auth-brand-eyebrow {
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 1.5px;
  text-transform: uppercase;
  color: #14B8A6;
  margin-bottom: 12px;
}

.auth-brand-headline {
  font-size: 38px;
  font-weight: 800;
  color: #fff;
  line-height: 1.15;
  letter-spacing: -0.5px;
  margin-bottom: 16px;
}

.auth-brand-sub {
  font-size: 15px;
  color: rgba(255,255,255,0.65);
  line-height: 1.7;
  max-width: 340px;
  margin-bottom: 36px;
}

.auth-brand-features {
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 14px;
  margin-bottom: 48px;
}

.auth-brand-feature {
  display: flex;
  align-items: center;
  gap: 12px;
  font-size: 14px;
  color: rgba(255,255,255,0.75);
}

.auth-brand-feature-icon {
  width: 32px;
  height: 32px;
  background: rgba(255,255,255,0.08);
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #14B8A6;
  flex-shrink: 0;
}

.auth-brand-disclaimer {
  font-size: 11px;
  color: rgba(255,255,255,0.35);
  line-height: 1.6;
  max-width: 320px;
  margin-top: auto;
}

/* ── Abstract illustration ── */
.auth-brand-illustration {
  position: absolute;
  bottom: -60px;
  right: -60px;
  width: 320px;
  height: 320px;
  pointer-events: none;
}

.auth-illus-ring {
  position: absolute;
  border-radius: 50%;
  border: 1px solid rgba(255,255,255,0.06);
}
.auth-illus-ring--1 { width: 200px; height: 200px; top: 60px; left: 60px; }
.auth-illus-ring--2 { width: 280px; height: 280px; top: 20px; left: 20px; }
.auth-illus-ring--3 { width: 320px; height: 320px; top: 0; left: 0; border-color: rgba(20,184,166,0.08); }

.auth-illus-dot {
  position: absolute;
  border-radius: 50%;
  background: rgba(20,184,166,0.25);
}
.auth-illus-dot--1 { width: 8px; height: 8px; top: 80px; left: 140px; }
.auth-illus-dot--2 { width: 5px; height: 5px; top: 160px; left: 60px; background: rgba(255,255,255,0.2); }
.auth-illus-dot--3 { width: 10px; height: 10px; top: 200px; left: 200px; }

/* ── Auth card ── */
.auth-card {
  background: #fff;
  border-radius: 20px;
  padding: 32px 28px;
  width: 100%;
  max-width: 400px;
  box-shadow: 0 4px 32px rgba(0,0,0,0.08), 0 1px 4px rgba(0,0,0,0.04);
}

/* ── Tabs ── */
.auth-tabs {
  display: flex;
  gap: 4px;
  background: #F3F4F6;
  border-radius: 10px;
  padding: 4px;
  margin-bottom: 28px;
}

.auth-tab {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 9px 12px;
  border: none;
  border-radius: 7px;
  background: transparent;
  color: #6B7280;
  font-size: 13.5px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.18s ease;
  font-family: inherit;
}

.auth-tab--active {
  background: #fff;
  color: #111827;
  font-weight: 600;
  box-shadow: 0 1px 6px rgba(0,0,0,0.10);
}

.auth-tab:hover:not(.auth-tab--active) {
  color: #374151;
  background: rgba(255,255,255,0.5);
}

/* ── API error banner ── */
.auth-api-error {
  display: flex;
  align-items: center;
  gap: 8px;
  background: #FEF2F2;
  border: 1px solid #FECACA;
  color: #DC2626;
  border-radius: 8px;
  padding: 10px 14px;
  font-size: 13.5px;
  margin-bottom: 16px;
  line-height: 1.4;
}

/* ── Input field ── */
.auth-field {
  margin-bottom: 16px;
}

.auth-label {
  display: block;
  font-size: 13px;
  font-weight: 600;
  color: #374151;
  margin-bottom: 6px;
}

.auth-input-wrap {
  position: relative;
}

.auth-input {
  width: 100%;
  padding: 11px 14px;
  border: 1.5px solid #E5E7EB;
  border-radius: 10px;
  font-size: 15px;
  color: #111827;
  background: #fff;
  outline: none;
  transition: border-color 0.18s, box-shadow 0.18s;
  font-family: inherit;
  box-sizing: border-box;
}

.auth-input::placeholder { color: #9CA3AF; }

.auth-input:focus {
  border-color: #3B82F6;
  box-shadow: 0 0 0 3px rgba(59,130,246,0.12);
}

.auth-input--icon-left { padding-left: 40px; }
.auth-input--icon-right { padding-right: 40px; }

.auth-input--error {
  border-color: #EF4444;
}
.auth-input--error:focus {
  border-color: #EF4444;
  box-shadow: 0 0 0 3px rgba(239,68,68,0.12);
}

.auth-input-icon {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  display: flex;
  align-items: center;
  justify-content: center;
  color: #9CA3AF;
  pointer-events: none;
}

.auth-input-icon--left { left: 13px; }
.auth-input-icon--right { right: 13px; pointer-events: auto; }

.auth-pw-toggle {
  background: none;
  border: none;
  cursor: pointer;
  padding: 4px;
  border-radius: 4px;
  color: #9CA3AF;
  transition: color 0.15s;
  font-family: inherit;
}
.auth-pw-toggle:hover { color: #6B7280; }

.auth-field-error {
  font-size: 12px;
  color: #EF4444;
  margin-top: 5px;
  line-height: 1.4;
}

/* ── Submit button ── */
.auth-btn {
  width: 100%;
  padding: 13px 20px;
  background: #3B82F6;
  color: #fff;
  border: none;
  border-radius: 10px;
  font-size: 15px;
  font-weight: 600;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  margin-top: 8px;
  margin-bottom: 20px;
  transition: background 0.18s;
  font-family: inherit;
  letter-spacing: 0.1px;
}

.auth-btn:hover:not(.auth-btn--disabled) {
  background: #2563EB;
}

.auth-btn--disabled {
  background: #93C5FD;
  cursor: not-allowed;
}

.auth-btn-spinner {
  animation: spin 0.8s linear infinite;
}

/* ── Switch mode ── */
.auth-switch {
  text-align: center;
  font-size: 13.5px;
  color: #6B7280;
}

.auth-switch-link {
  background: none;
  border: none;
  color: #3B82F6;
  font-size: 13.5px;
  font-weight: 600;
  cursor: pointer;
  padding: 0;
  font-family: inherit;
  text-decoration: none;
  transition: color 0.15s;
}
.auth-switch-link:hover { color: #2563EB; text-decoration: underline; }

/* ── Mobile brand ── */
.auth-mobile-brand {
  font-size: 12px;
  color: #9CA3AF;
  margin-top: 20px;
  text-align: center;
  letter-spacing: 0.5px;
}

@media (min-width: 900px) {
  .auth-mobile-brand { display: none; }
}

/* ── Animations ── */
@keyframes spin { to { transform: rotate(360deg); } }

/* ── Focus ring ── */
.auth-tab:focus-visible,
.auth-btn:focus-visible,
.auth-switch-link:focus-visible,
.auth-pw-toggle:focus-visible {
  outline: 3px solid #3B82F6;
  outline-offset: 2px;
}
`;
