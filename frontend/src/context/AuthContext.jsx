import { createContext, useCallback, useContext, useState, useEffect } from 'react';
import {
  supabase,
  isSupabaseConfigured,
  signInWithGoogle,
  signInWithEmail,
  signUpWithEmail,
  signOut,
  getSession,
} from '../api/supabaseClient';
import toast from 'react-hot-toast';

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState('signin'); // 'signin' | 'signup'
  const isConfigured = isSupabaseConfigured();

  useEffect(() => {
    // 1. Initial session check
    const initSession = async () => {
      try {
        const { data } = await getSession();
        if (data?.session) {
          setSession(data.session);
          setUser(data.session.user);
        }
      } catch (err) {
        console.error('Session init error:', err);
      } finally {
        setLoading(false);
      }
    };

    initSession();

    // 2. Supabase auth listener (if configured)
    if (isConfigured && supabase) {
      const {
        data: { subscription },
      } = supabase.auth.onAuthStateChange((_event, newSession) => {
        setSession(newSession);
        setUser(newSession?.user || null);
        setLoading(false);
      });

      return () => {
        subscription.unsubscribe();
      };
    }
  }, [isConfigured]);

  const openAuthModal = useCallback((mode = 'signin') => {
    setAuthMode(mode);
    setAuthModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => {
    setAuthModalOpen(false);
  }, []);

  const handleGoogleLogin = async () => {
    try {
      const { data, error } = await signInWithGoogle();
      if (error) throw error;
      if (!isConfigured && data?.user) {
        setUser(data.user);
        toast.success(`Welcome, ${data.user.user_metadata?.full_name || 'User'}!`);
        closeAuthModal();
      }
    } catch (err) {
      toast.error(err.message || 'Failed to sign in with Google');
    }
  };

  const handleEmailLogin = async (email, password) => {
    try {
      const { data, error } = await signInWithEmail(email, password);
      if (error) throw error;
      if (!isConfigured && data?.user) {
        setUser(data.user);
      }
      toast.success('Signed in successfully');
      closeAuthModal();
      return true;
    } catch (err) {
      toast.error(err.message || 'Login failed');
      return false;
    }
  };

  const handleEmailSignup = async (email, password, fullName) => {
    try {
      const { data, error } = await signUpWithEmail(email, password, fullName);
      if (error) throw error;
      if (!isConfigured && data?.user) {
        setUser(data.user);
      }
      toast.success(isConfigured ? 'Account created! Please check your email to confirm.' : 'Account created successfully!');
      closeAuthModal();
      return true;
    } catch (err) {
      toast.error(err.message || 'Sign up failed');
      return false;
    }
  };

  const handleLogout = async () => {
    try {
      await signOut();
      setUser(null);
      setSession(null);
      toast.success('Signed out');
    } catch (err) {
      toast.error(err.message || 'Logout failed');
    }
  };

  const value = {
    user,
    session,
    loading,
    isConfigured,
    authModalOpen,
    authMode,
    setAuthMode,
    openAuthModal,
    closeAuthModal,
    loginWithGoogle: handleGoogleLogin,
    loginWithEmail: handleEmailLogin,
    signupWithEmail: handleEmailSignup,
    logout: handleLogout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
}
