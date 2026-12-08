import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { X, CheckCircle2, AlertCircle, Copy, ExternalLink } from 'lucide-react';
import toast from 'react-hot-toast';
import LiquidGlassButton from './LiquidGlassButton';

export default function SupabaseConfigModal({ isOpen, onClose }) {
  const { isConfigured } = useAuth();
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const handleCopyEnv = () => {
    const text = `VITE_SUPABASE_URL=https://your-project-id.supabase.co\nVITE_SUPABASE_ANON_KEY=your-anon-key-here`;
    navigator.clipboard.writeText(text);
    setCopied(true);
    toast.success('Copied .env format to clipboard');
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-card"
        onClick={(e) => e.stopPropagation()}
        style={{
          maxWidth: '620px',
          width: '90%',
          maxHeight: '88vh',
          overflowY: 'auto',
          padding: '34px',
          borderRadius: '28px',
          position: 'relative',
        }}
      >
        {/* Close Button */}
        <LiquidGlassButton
          variant="icon"
          size="icon"
          onClick={onClose}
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
        <div style={{ marginBottom: '22px' }}>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '4px 12px',
              background: isConfigured ? 'rgba(16, 185, 129, 0.1)' : 'rgba(229, 165, 75, 0.1)',
              border: `1px solid ${isConfigured ? 'rgba(16, 185, 129, 0.2)' : 'rgba(229, 165, 75, 0.2)'}`,
              borderRadius: '999px',
              fontSize: '0.75rem',
              fontWeight: 600,
              color: isConfigured ? '#059669' : '#D97706',
              marginBottom: '10px',
            }}
          >
            {isConfigured ? <CheckCircle2 size={13} /> : <AlertCircle size={13} />}
            {isConfigured ? 'Connected to PostgreSQL (Supabase)' : 'Local Offline Mode Active'}
          </div>

          <h2 style={{ fontSize: '1.45rem', fontWeight: 700, margin: 0, color: 'var(--text-main)' }}>
            PostgreSQL & Google OAuth <span className="serif-accent">Setup</span>
          </h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.84rem', margin: '4px 0 0' }}>
            ElectroBill Predictor uses Supabase (PostgreSQL) for persistence and Google OAuth for authentication.
          </p>
        </div>

        {/* Steps */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Step 1 */}
          <div
            style={{
              padding: '16px',
              borderRadius: '16px',
              background: 'rgba(255, 255, 255, 0.7)',
              border: '1px solid rgba(0, 0, 0, 0.07)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
              <span
                style={{
                  width: '22px',
                  height: '22px',
                  borderRadius: '50%',
                  background: 'var(--accent-purple)',
                  color: '#FFF',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '0.75rem',
                  fontWeight: 700,
                }}
              >
                1
              </span>
              <strong style={{ fontSize: '0.9rem', color: 'var(--text-main)' }}>
                Create Free Supabase Project
              </strong>
            </div>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', margin: '0 0 10px 30px' }}>
              Sign up at Supabase and create a new project. PostgreSQL database and authentication are 100% free.
            </p>
            <a
              href="https://supabase.com"
              target="_blank"
              rel="noreferrer"
              style={{
                marginLeft: '30px',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                fontSize: '0.78rem',
                color: 'var(--accent-purple)',
                fontWeight: 600,
                textDecoration: 'none',
              }}
            >
              Open supabase.com <ExternalLink size={12} />
            </a>
          </div>

          {/* Step 2 */}
          <div
            style={{
              padding: '16px',
              borderRadius: '16px',
              background: 'rgba(255, 255, 255, 0.7)',
              border: '1px solid rgba(0, 0, 0, 0.07)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
              <span
                style={{
                  width: '22px',
                  height: '22px',
                  borderRadius: '50%',
                  background: 'var(--accent-teal)',
                  color: '#FFF',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '0.75rem',
                  fontWeight: 700,
                }}
              >
                2
              </span>
              <strong style={{ fontSize: '0.9rem', color: 'var(--text-main)' }}>
                Run Database Schema (SQL Editor)
              </strong>
            </div>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', margin: '0 0 8px 30px' }}>
              In your Supabase project dashboard, navigate to <strong>SQL Editor</strong>, open a new query, and paste the contents of <code>supabase_schema.sql</code> (located in your project root). It creates the tables and Row Level Security rules automatically.
            </p>
          </div>

          {/* Step 3 */}
          <div
            style={{
              padding: '16px',
              borderRadius: '16px',
              background: 'rgba(255, 255, 255, 0.7)',
              border: '1px solid rgba(0, 0, 0, 0.07)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
              <span
                style={{
                  width: '22px',
                  height: '22px',
                  borderRadius: '50%',
                  background: '#4285F4',
                  color: '#FFF',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '0.75rem',
                  fontWeight: 700,
                }}
              >
                3
              </span>
              <strong style={{ fontSize: '0.9rem', color: 'var(--text-main)' }}>
                Enable Google OAuth (Optional)
              </strong>
            </div>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', margin: '0 0 6px 30px' }}>
              Go to <strong>Authentication &rarr; Providers &rarr; Google</strong>, toggle "Enable Google", and paste your Google Client ID and Secret from Google Cloud Console.
            </p>
          </div>

          {/* Step 4 */}
          <div
            style={{
              padding: '16px',
              borderRadius: '16px',
              background: 'rgba(255, 255, 255, 0.7)',
              border: '1px solid rgba(0, 0, 0, 0.07)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span
                  style={{
                    width: '22px',
                    height: '22px',
                    borderRadius: '50%',
                    background: 'var(--accent-amber)',
                    color: '#FFF',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '0.75rem',
                    fontWeight: 700,
                  }}
                >
                  4
                </span>
                <strong style={{ fontSize: '0.9rem', color: 'var(--text-main)' }}>
                  Set API Keys in <code>frontend/.env</code>
                </strong>
              </div>
              <LiquidGlassButton
                variant="ghost"
                size="xs"
                rounded={24}
                textColor="#10B981"
                onClick={handleCopyEnv}
              >
                <Copy size={12} />
                {copied ? 'Copied' : 'Copy'}
              </LiquidGlassButton>
            </div>
            <pre
              style={{
                margin: '8px 0 0 30px',
                padding: '10px 14px',
                borderRadius: '10px',
                background: 'rgba(0,0,0,0.04)',
                fontSize: '0.75rem',
                fontFamily: 'monospace',
                color: 'var(--text-main)',
                overflowX: 'auto',
              }}
            >
              VITE_SUPABASE_URL=https://your-project.supabase.co{'\n'}
              VITE_SUPABASE_ANON_KEY=your-anon-key-here
            </pre>
          </div>
        </div>

        {/* Footer */}
        <div style={{ marginTop: '24px', textAlign: 'center' }}>
          <LiquidGlassButton
            variant="primary"
            size="sm"
            rounded={28}
            padding="10px 24px"
            onClick={onClose}
          >
            Got It
          </LiquidGlassButton>
        </div>
      </div>
    </div>
  );
}
