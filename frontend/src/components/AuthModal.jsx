import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { X, Mail, Lock, User, Sparkles, Database, ShieldCheck } from 'lucide-react';
import LiquidGlassButton from './LiquidGlassButton';

export default function AuthModal() {
  const {
    authModalOpen,
    closeAuthModal,
    authMode,
    setAuthMode,
    loginWithGoogle,
    loginWithEmail,
    signupWithEmail,
    isConfigured,
  } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [loading, setLoading] = useState(false);

  if (!authModalOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (authMode === 'signup') {
        await signupWithEmail(email, password, fullName);
      } else {
        await loginWithEmail(email, password);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={closeAuthModal}>
      <div
        className="modal-card auth-modal-card"
        onClick={(e) => e.stopPropagation()}
        style={{
          maxWidth: '440px',
          width: '90%',
          padding: '36px',
          borderRadius: '28px',
          position: 'relative',
        }}
      >
        {/* Close Button */}
        <LiquidGlassButton
          variant="icon"
          size="icon"
          onClick={closeAuthModal}
          className="modal-close-btn"
          aria-label="Close modal"
          style={{
            position: 'absolute',
            top: '20px',
            right: '20px',
          }}
        >
          <X size={16} />
        </LiquidGlassButton>

        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: '24px' }}>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '4px 12px',
              background: 'rgba(124, 108, 240, 0.08)',
              border: '1px solid rgba(124, 108, 240, 0.15)',
              borderRadius: '999px',
              fontSize: '0.75rem',
              fontWeight: 600,
              color: 'var(--accent-purple)',
              marginBottom: '12px',
            }}
          >
            <ShieldCheck size={13} />
            PostgreSQL & Supabase Auth
          </div>

          <h2
            style={{
              fontSize: '1.6rem',
              fontWeight: 700,
              color: 'var(--text-main)',
              letterSpacing: '-0.02em',
              marginBottom: '6px',
            }}
          >
            {authMode === 'signup' ? 'Create an ' : 'Welcome to '}
            <span className="serif-accent">{authMode === 'signup' ? 'Account' : 'ElectroBill'}</span>
          </h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
            {authMode === 'signup'
              ? 'Save your datasets and sync prediction models across sessions'
              : 'Sign in to access your saved bills and prediction history'}
          </p>
        </div>

        {/* Database Mode Pill */}
        {!isConfigured && (
          <div
            style={{
              background: 'rgba(62, 207, 180, 0.08)',
              border: '1px solid rgba(62, 207, 180, 0.25)',
              borderRadius: '12px',
              padding: '10px 14px',
              marginBottom: '20px',
              fontSize: '0.75rem',
              color: '#1A7F6E',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
            }}
          >
            <Database size={15} style={{ flexShrink: 0 }} />
            <span>
              <strong>Local Mode:</strong> Test with any email or Google login. Connect Supabase in <code>.env</code> for live cloud PostgreSQL.
            </span>
          </div>
        )}

        {/* Google OAuth Button */}
        <LiquidGlassButton
          variant="secondary"
          size="md"
          fullWidth
          rounded={28}
          padding="12px 18px"
          gap={12}
          onClick={loginWithGoogle}
          style={{ marginBottom: '18px' }}
        >
          {/* Official Google Logo SVG */}
          <svg width="18" height="18" viewBox="0 0 24 24">
            <path
              fill="#4285F4"
              d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.8-2.4 3.65v3h3.88c2.27-2.09 3.66-5.17 3.66-9.09z"
            />
            <path
              fill="#34A853"
              d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.27v3.09C3.25 21.3 7.31 24 12 24z"
            />
            <path
              fill="#FBBC05"
              d="M5.28 14.32c-.25-.72-.38-1.49-.38-2.32s.13-1.6.38-2.32V6.59H1.27C.46 8.21 0 10.05 0 12s.46 3.79 1.27 5.41l4.01-3.09z"
            />
            <path
              fill="#EA4335"
              d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.25 2.7 1.27 6.59l4.01 3.09c.95-2.83 3.6-4.93 6.72-4.93z"
            />
          </svg>
          Continue with Google
        </LiquidGlassButton>

        {/* Divider */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            marginBottom: '20px',
          }}
        >
          <div style={{ flex: 1, height: '1px', background: 'rgba(0,0,0,0.08)' }} />
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 500 }}>
            or with email
          </span>
          <div style={{ flex: 1, height: '1px', background: 'rgba(0,0,0,0.08)' }} />
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {authMode === 'signup' && (
            <div>
              <label
                style={{
                  display: 'block',
                  fontSize: '0.78rem',
                  fontWeight: 600,
                  color: 'var(--text-muted)',
                  marginBottom: '5px',
                }}
              >
                Full Name
              </label>
              <div style={{ position: 'relative' }}>
                <User
                  size={16}
                  style={{
                    position: 'absolute',
                    left: '12px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    color: 'var(--text-muted)',
                  }}
                />
                <input
                  type="text"
                  required
                  placeholder="e.g. Alex Rivera"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '11px 14px 11px 36px',
                    borderRadius: '12px',
                    border: '1px solid rgba(0, 0, 0, 0.1)',
                    background: 'rgba(255, 255, 255, 0.8)',
                    fontSize: '0.88rem',
                    color: 'var(--text-main)',
                    outline: 'none',
                  }}
                />
              </div>
            </div>
          )}

          <div>
            <label
              style={{
                display: 'block',
                fontSize: '0.78rem',
                fontWeight: 600,
                color: 'var(--text-muted)',
                marginBottom: '5px',
              }}
            >
              Email Address
            </label>
            <div style={{ position: 'relative' }}>
              <Mail
                size={16}
                style={{
                  position: 'absolute',
                  left: '12px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: 'var(--text-muted)',
                }}
              />
              <input
                type="email"
                required
                placeholder="you@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                style={{
                  width: '100%',
                  padding: '11px 14px 11px 36px',
                  borderRadius: '12px',
                  border: '1px solid rgba(0, 0, 0, 0.1)',
                  background: 'rgba(255, 255, 255, 0.8)',
                  fontSize: '0.88rem',
                  color: 'var(--text-main)',
                  outline: 'none',
                }}
              />
            </div>
          </div>

          <div>
            <label
              style={{
                display: 'block',
                fontSize: '0.78rem',
                fontWeight: 600,
                color: 'var(--text-muted)',
                marginBottom: '5px',
              }}
            >
              Password
            </label>
            <div style={{ position: 'relative' }}>
              <Lock
                size={16}
                style={{
                  position: 'absolute',
                  left: '12px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: 'var(--text-muted)',
                }}
              />
              <input
                type="password"
                required
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                style={{
                  width: '100%',
                  padding: '11px 14px 11px 36px',
                  borderRadius: '12px',
                  border: '1px solid rgba(0, 0, 0, 0.1)',
                  background: 'rgba(255, 255, 255, 0.8)',
                  fontSize: '0.88rem',
                  color: 'var(--text-main)',
                  outline: 'none',
                }}
              />
            </div>
          </div>

          <LiquidGlassButton
            type="submit"
            disabled={loading}
            variant="primary"
            size="md"
            fullWidth
            rounded={28}
            padding="13px"
            style={{ marginTop: '6px' }}
          >
            {loading ? 'Processing...' : authMode === 'signup' ? 'Create Account' : 'Sign In'}
            <Sparkles size={15} />
          </LiquidGlassButton>
        </form>

        {/* Toggle between Sign In & Sign Up */}
        <div style={{ textAlign: 'center', marginTop: '20px', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
          {authMode === 'signup' ? (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              Already have an account?
              <LiquidGlassButton
                variant="ghost"
                size="xs"
                padding="3px 10px"
                rounded={24}
                textColor="#10B981"
                onClick={() => setAuthMode('signin')}
              >
                Sign In
              </LiquidGlassButton>
            </span>
          ) : (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              Don't have an account?
              <LiquidGlassButton
                variant="ghost"
                size="xs"
                padding="3px 10px"
                rounded={24}
                textColor="#10B981"
                onClick={() => setAuthMode('signup')}
              >
                Create one free
              </LiquidGlassButton>
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
