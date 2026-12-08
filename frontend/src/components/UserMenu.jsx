import { useState, useRef, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import LiquidGlassButton from './LiquidGlassButton';
import {
  LogIn, LogOut, Database, FileSpreadsheet,
  History, ChevronDown, Shield
} from 'lucide-react';

export default function UserMenu({ darkSurface = false, onOpenSavedBills, onOpenPredictionHistory, onOpenSetupModal }) {
  const { user, openAuthModal, logout, isConfigured } = useAuth();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  if (!user) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        <LiquidGlassButton
          variant={darkSurface ? 'primaryDark' : 'primary'}
          size="sm"
          rounded={28}
          padding="7px 18px"
          onClick={() => openAuthModal('signin')}
        >
          <LogIn size={14} />
          Sign In
        </LiquidGlassButton>
      </div>
    );
  }

  const fullName = user.user_metadata?.full_name || user.email?.split('@')[0] || 'User';
  const firstName = fullName.split(' ')[0];
  const avatar = user.user_metadata?.avatar_url;
  const isGoogle = user.app_metadata?.provider === 'google' || user.user_metadata?.avatar_url;

  return (
    <div ref={menuRef} style={{ position: 'relative', flexShrink: 0 }}>
      <LiquidGlassButton
        variant={darkSurface ? 'glassDark' : 'secondary'}
        size="xs"
        rounded={28}
        padding="4px 10px 4px 5px"
        onClick={() => setDropdownOpen(!dropdownOpen)}
      >
        {avatar ? (
          <img
            src={avatar}
            alt={fullName}
            style={{
              width: '26px',
              height: '26px',
              borderRadius: '50%',
              objectFit: 'cover',
            }}
          />
        ) : (
          <div
            style={{
              width: '26px',
              height: '26px',
              borderRadius: '50%',
              background: 'linear-gradient(135deg, #10B981, #0EA5E9)',
              color: '#FFFFFF',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 700,
              fontSize: '0.75rem',
            }}
          >
            {fullName.charAt(0).toUpperCase()}
          </div>
        )}
        <span
          style={{
            fontSize: '0.82rem',
            fontWeight: 600,
            color: darkSurface ? '#F8FAFC' : 'var(--text-main)',
            maxWidth: '85px',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
        >
          {firstName}
        </span>
        <ChevronDown size={14} style={{ color: darkSurface ? '#94A3B8' : 'var(--text-muted)' }} />
      </LiquidGlassButton>

      {/* Dropdown Card */}
      {dropdownOpen && (
        <div
          className="glass-card"
          style={{
            position: 'absolute',
            top: 'calc(100% + 8px)',
            right: 0,
            width: '260px',
            padding: '14px',
            borderRadius: '20px',
            boxShadow: '0 16px 40px rgba(0,0,0,0.12)',
            zIndex: 1000,
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
          }}
        >
          {/* User Info Header */}
          <div
            style={{
              padding: '8px 10px',
              borderBottom: '1px solid rgba(0,0,0,0.06)',
              marginBottom: '4px',
            }}
          >
            <div style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--text-main)' }}>
              {fullName}
            </div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', wordBreak: 'break-all' }}>
              {user.email}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '6px' }}>
              <span
                style={{
                  fontSize: '0.68rem',
                  padding: '2px 8px',
                  borderRadius: '999px',
                  background: isGoogle ? 'rgba(66, 133, 244, 0.1)' : 'rgba(124, 108, 240, 0.1)',
                  color: isGoogle ? '#2563EB' : 'var(--accent-purple)',
                  fontWeight: 600,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                }}
              >
                <Shield size={10} />
                {isGoogle ? 'Google Auth' : 'Supabase Auth'}
              </span>
              <span
                style={{
                  fontSize: '0.68rem',
                  padding: '2px 8px',
                  borderRadius: '999px',
                  background: isConfigured ? 'rgba(16, 185, 129, 0.1)' : 'rgba(245, 158, 11, 0.1)',
                  color: isConfigured ? '#059669' : '#D97706',
                  fontWeight: 600,
                }}
              >
                {isConfigured ? 'PostgreSQL' : 'Local Demo'}
              </span>
            </div>
          </div>

          {/* Menu Items */}
          <LiquidGlassButton
            variant="ghost"
            size="sm"
            fullWidth
            justifyContent="flex-start"
            padding="8px 12px"
            rounded={24}
            onClick={() => {
              setDropdownOpen(false);
              onOpenSavedBills?.();
            }}
          >
            <FileSpreadsheet size={16} style={{ color: '#10B981' }} />
            Saved Datasets & Bills
          </LiquidGlassButton>

          <LiquidGlassButton
            variant="ghost"
            size="sm"
            fullWidth
            justifyContent="flex-start"
            padding="8px 12px"
            rounded={24}
            onClick={() => {
              setDropdownOpen(false);
              onOpenPredictionHistory?.();
            }}
          >
            <History size={16} style={{ color: 'var(--accent-teal)' }} />
            Prediction History
          </LiquidGlassButton>

          <LiquidGlassButton
            variant="ghost"
            size="sm"
            fullWidth
            justifyContent="flex-start"
            padding="8px 12px"
            rounded={24}
            onClick={() => {
              setDropdownOpen(false);
              onOpenSetupModal?.();
            }}
          >
            <Database size={16} style={{ color: '#E5A54B' }} />
            Supabase DB Config
          </LiquidGlassButton>

          <div style={{ height: '1px', background: 'rgba(0,0,0,0.06)', margin: '4px 0' }} />

          <LiquidGlassButton
            variant="danger"
            size="sm"
            fullWidth
            justifyContent="flex-start"
            padding="8px 12px"
            rounded={24}
            onClick={() => {
              setDropdownOpen(false);
              logout();
            }}
          >
            <LogOut size={16} />
            Sign Out
          </LiquidGlassButton>
        </div>
      )}
    </div>
  );
}
