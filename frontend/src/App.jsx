import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { AppProvider, useApp } from './context/AppContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Toaster } from 'react-hot-toast';
import TopNav from './components/TopNav';
import AuthModal from './components/AuthModal';
import SavedBillsModal from './components/SavedBillsModal';
import PredictionHistoryModal from './components/PredictionHistoryModal';
import SupabaseConfigModal from './components/SupabaseConfigModal';
import Landing from './pages/Landing';
import Dashboard from './pages/Dashboard';
import DataInput from './pages/DataInput';
import Prediction from './pages/Prediction';
import ModelComparison from './pages/ModelComparison';
import Suggestions from './pages/Suggestions';
import Breakdown from './pages/Breakdown';
import Validation from './pages/Validation';
import Privacy from './pages/Privacy';
import Terms from './pages/Terms';
import About from './pages/About';
import Contact from './pages/Contact';
import Disclaimer from './pages/Disclaimer';
import FAQ from './pages/FAQ';

const PROTECTED_PATHS = new Set([
  '/dashboard',
  '/input',
  '/prediction',
  '/comparison',
  '/suggestions',
  '/breakdown',
  '/validation',
]);

function AppLayout() {
  const {
    mode,
    setMode,
    pendingMode,
    setPendingMode,
    resetSessionWorkspaces,
    savedBillsOpen,
    setSavedBillsOpen,
    predictionHistoryOpen,
    setPredictionHistoryOpen,
    setupModalOpen,
    setSetupModalOpen,
  } = useApp();
  const { user, loading: authLoading, openAuthModal } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  // Clear active workspace when user signs out or session expires
  useEffect(() => {
    if (!authLoading && !user && mode !== null) {
      resetSessionWorkspaces();
    }
  }, [authLoading, user, mode, resetSessionWorkspaces]);

  // If user tried to access a protected route while signed out, redirect to Landing and prompt auth
  useEffect(() => {
    if (!authLoading && !user && PROTECTED_PATHS.has(location.pathname)) {
      openAuthModal('signin');
      navigate('/', { replace: true });
    }
  }, [authLoading, user, location.pathname, openAuthModal, navigate]);

  // Once signed in, resume intended mode if one was selected from Landing
  useEffect(() => {
    if (user && pendingMode) {
      const target = pendingMode;
      setPendingMode(null);
      setMode(target);
      navigate('/dashboard', { replace: true });
    }
  }, [user, pendingMode, setPendingMode, setMode, navigate]);

  const renderProtectedOrLanding = () => {
    if (authLoading) {
      return (
        <div
          style={{
            minHeight: '100vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#64748B',
            fontFamily: 'Inter, sans-serif',
            fontSize: '0.95rem',
          }}
        >
          Verifying session...
        </div>
      );
    }

    if (!user) {
      return <Landing />;
    }

    if (!mode) {
      return <Landing />;
    }

    return (
      <div className="app-layout">
        <TopNav />
        <main className="main-content">
          <Routes>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/input" element={<DataInput />} />
            <Route path="/prediction" element={<Prediction />} />
            <Route path="/comparison" element={<ModelComparison />} />
            <Route path="/suggestions" element={<Suggestions />} />
            <Route path="/breakdown" element={<Breakdown />} />
            <Route path="/validation" element={<Validation />} />
            <Route path="/about" element={<About />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/faq" element={<FAQ />} />
            <Route path="/disclaimer" element={<Disclaimer />} />
            <Route path="/privacy" element={<Privacy />} />
            <Route path="/terms" element={<Terms />} />
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </main>
      </div>
    );
  };

  return (
    <>
      <AuthModal />
      {user && (
        <>
          <SavedBillsModal isOpen={savedBillsOpen} onClose={() => setSavedBillsOpen(false)} />
          <PredictionHistoryModal
            isOpen={predictionHistoryOpen}
            onClose={() => setPredictionHistoryOpen(false)}
          />
          <SupabaseConfigModal
            isOpen={setupModalOpen}
            onClose={() => setSetupModalOpen(false)}
          />
        </>
      )}

      <Routes>
        <Route path="/about" element={<About />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/faq" element={<FAQ />} />
        <Route path="/disclaimer" element={<Disclaimer />} />
        <Route path="/privacy" element={<Privacy />} />
        <Route path="/terms" element={<Terms />} />
        <Route path="*" element={renderProtectedOrLanding()} />
      </Routes>
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppProvider>
          <Toaster
            position="top-right"
            toastOptions={{
              style: {
                background: 'rgba(255, 255, 255, 0.85)',
                backdropFilter: 'blur(16px)',
                color: '#1A1A2E',
                border: '1px solid rgba(255,255,255,0.5)',
                fontFamily: 'Inter, sans-serif',
                fontSize: '0.85rem',
                boxShadow: '0 12px 40px rgba(0,0,0,0.08)',
                borderRadius: '16px',
              },
            }}
          />
          <Routes>
            <Route path="/*" element={<AppLayout />} />
          </Routes>
        </AppProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
