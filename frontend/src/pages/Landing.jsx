import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import UserMenu from '../components/UserMenu';
import Vortex from '../components/Vortex';
import LiquidGlassButton from '../components/LiquidGlassButton';
import {
  Home, Factory, Zap, ArrowRight, Sparkles,
  Plus, Shield, Database, Activity,
  CheckCircle2, Cpu
} from 'lucide-react';

const FAQ_DATA = [
  {
    q: 'How does ElectroBill predict my electricity bill?',
    a: 'It trains up to 6 ML models (Linear Regression, SVR with RBF kernel, Polynomial degree-2, Random Forest, Gradient Boosting, and XGBoost) depending on dataset size, plus an OLS statistical report. The model with the highest composite score across R², MAPE, and MAE is used for your forecast.'
  },
  {
    q: 'What data format does it support?',
    a: 'Standard CSV files with columns like date, kwh_consumed, bill_amount, and optionally temperature, occupants, or industrial machine data. Column names are matched automatically.'
  },
  {
    q: 'Is my data secure?',
    a: 'Yes. Data is stored in Supabase PostgreSQL with Row Level Security. Only your logged-in session can access your uploads and predictions. Nothing is shared with third parties.'
  },
  {
    q: 'Can I use this for factories or commercial buildings?',
    a: 'Yes. Industrial mode supports Time-of-Day billing (peak/off-peak rates), maximum demand (kVA) tracking, power factor monitoring, and shift-based load analysis.'
  },
];

const ML_MODELS = [
  {
    name: 'Linear Regression',
    type: 'Parametric Baseline',
    badge: 'All datasets',
    metric: 'Fast baseline',
    desc: 'Finds the straight-line relationship between weather, calendar, and kWh consumption.',
  },
  {
    name: 'SVR (RBF)',
    type: 'Kernel RBF',
    badge: '6+ rows',
    metric: 'Non-linear patterns',
    desc: 'Uses StandardScaler and an RBF kernel to capture non-linear spikes like summer AC loads.',
  },
  {
    name: 'Polynomial (deg=2)',
    type: 'Degree-2 Expansion',
    badge: '10+ rows',
    metric: 'Curved relationships',
    desc: 'Expands quadratic and interaction terms so linear regression can model progressive tariff curves.',
  },
  {
    name: 'Random Forest',
    type: 'Bagged Ensemble',
    badge: '15+ rows',
    metric: 'Handles outliers',
    desc: 'Averages 100 decision trees to produce stable predictions even when your data has irregular months.',
  },
  {
    name: 'Gradient Boosting',
    type: 'Sequential Ensemble',
    badge: '15+ rows',
    metric: 'Error correction',
    desc: 'Builds 100 trees sequentially with subsampling, each tree correcting the previous errors.',
  },
  {
    name: 'XGBoost',
    type: 'Regularized Boosting',
    badge: '20+ rows',
    metric: 'L1/L2 regularized',
    desc: 'Gradient boosted trees with L1/L2 regularization and column subsampling for larger datasets.',
  },
];

export default function Landing() {
  const { setMode, setPendingMode, setSavedBillsOpen, setPredictionHistoryOpen, setSetupModalOpen } = useApp();
  const { user, openAuthModal } = useAuth();
  const navigate = useNavigate();
  const [openFaq, setOpenFaq] = useState(null);

  const handleSelect = (selectedMode) => {
    if (!user) {
      setPendingMode(selectedMode);
      toast('Please sign in or create an account to continue');
      openAuthModal('signup');
      return;
    }
    setMode(selectedMode);
    navigate('/dashboard');
  };

  return (
    <div className="landing landing--ember">
      {/* 3D Vortex Backdrop */}
      <div className="landing-ember-bg">
        <Vortex
          background="#05070A"
          topRadius={420}
          waistRadius={56}
          waistPosition={50}
          bottomRadius={1250}
          twist={3.2}
          zoom={74}
          speed={11}
          direction="right"
          dots={true}
          comets={true}
          repel={true}
          lineOptions={{
            count: 260,
            color: '#10B981',
            glow: 10,
          }}
          dotOptions={{
            count: 7500,
            size: 20,
            color: '#DFE7E0',
            glow: 10,
            flicker: 10,
          }}
          cometOptions={{
            count: 14,
            speed: 7,
            color: '#3ECFB4',
            glow: 8,
            tail: 22,
            delay: 7,
            collide: 6,
          }}
          repelOptions={{
            radius: 65,
            strength: 12,
          }}
        />
      </div>

      {/* Kage Noise Grain & Vignette Overlays */}
      <div className="kage-grain" aria-hidden="true" />
      <div className="kage-vignette" aria-hidden="true" />

      {/* Floating Kage Navigation */}
      <nav className="landing-nav" aria-label="Main Navigation">
        <div className="landing-nav-logo" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
          <Zap size={20} />
          <span>ElectroBill</span>
          <span className="nav-badge-tag">ML.06</span>
        </div>

        <div className="landing-nav-links">
          <a href="#ch-ingestion">
            <span className="nav-idx">01</span>
            <span>Ingestion</span>
          </a>
          <a href="#ch-convergence">
            <span className="nav-idx">02</span>
            <span>Convergence</span>
          </a>
          <a href="#ch-modality">
            <span className="nav-idx">03</span>
            <span>Modality</span>
          </a>
          <a href="#ch-resolution">
            <span className="nav-idx">04</span>
            <span>Specs</span>
          </a>
        </div>

        <UserMenu
          darkSurface
          onOpenSavedBills={() => setSavedBillsOpen(true)}
          onOpenPredictionHistory={() => setPredictionHistoryOpen(true)}
          onOpenSetupModal={() => setSetupModalOpen(true)}
        />
      </nav>

      {/* Hero Section */}
      <div className="landing-hero-container">
        <div className="kage-eyebrow">
          <span className="kage-pulse-dot" />
          <span>ELECTRICITY BILL PREDICTION</span>
        </div>

        <h1 className="landing-title">
          Predict Your Next Electricity Bill Using 6 ML Models
        </h1>

        <p className="landing-subtitle">
          Upload your past electricity bills as CSV. Six machine learning models
          compete to find the most accurate prediction for your next bill.
        </p>

        <div className="landing-ctas">
          <LiquidGlassButton
            variant="primaryDark"
            size="lg"
            rounded={28}
            onClick={() => handleSelect('residential')}
          >
            <span>Get Started Free</span>
            <ArrowRight size={16} />
          </LiquidGlassButton>
          <LiquidGlassButton
            variant="glassDark"
            size="lg"
            rounded={28}
            onClick={() => handleSelect('industrial')}
          >
            <span>Industrial Facility Mode</span>
          </LiquidGlassButton>
        </div>

        {/* Chapter Cue Bar */}
        <div className="kage-cue-bar">
          <a href="#ch-ingestion" className="kage-cue-chip">
            <span className="chip-num">01</span>
            <span>HISTORICAL INGESTION</span>
          </a>
          <a href="#ch-convergence" className="kage-cue-chip">
            <span className="chip-num">02</span>
            <span>THE CONVERGENCE</span>
          </a>
          <a href="#ch-modality" className="kage-cue-chip">
            <span className="chip-num">03</span>
            <span>DUAL MODALITY</span>
          </a>
          <a href="#ch-resolution" className="kage-cue-chip">
            <span className="chip-num">04</span>
            <span>RESOLUTION</span>
          </a>
        </div>
      </div>

      {/* Chapters Container */}
      <main className="kage-chapters">
        {/* CHAPTER 01: Ingestion */}
        <section id="ch-ingestion" className="kage-chapter-section">
          <header className="kage-chapter-header">
            <div className="kage-chapter-meta">
              <span className="meta-num">01</span>
              <span className="meta-slash">//</span>
              <span className="meta-tag">HISTORICAL INGESTION</span>
            </div>
            <h2 className="kage-chapter-title">
              CSV Upload <span className="serif-accent">& Data Security</span>
            </h2>
            <p className="kage-chapter-desc">
              Upload your billing history as CSV. Your data is stored with row-level security
              in Supabase PostgreSQL, accessible only by your authenticated session.
            </p>
          </header>

          <div className="kage-grid-3">
            <div className="kage-card">
              <div className="kage-card-icon emerald">
                <Database size={24} />
              </div>
              <h3 className="kage-card-title">Multi-Column Parsing</h3>
              <p className="kage-card-desc">
                Reads kWh, billing dates, units consumed, and optional weather data
                from your CSV without manual column mapping.
              </p>
            </div>

            <div className="kage-card">
              <div className="kage-card-icon cyan">
                <Shield size={24} />
              </div>
              <h3 className="kage-card-title">Row Level Security</h3>
              <p className="kage-card-desc">
                Each user's data is isolated at the PostgreSQL level. No one else can
                see your uploads, models, or predictions.
              </p>
            </div>

            <div className="kage-card">
              <div className="kage-card-icon rose">
                <Activity size={24} />
              </div>
              <h3 className="kage-card-title">Auto Detection</h3>
              <p className="kage-card-desc">
                Automatically identifies whether your data is from a residential meter
                or an industrial facility based on the CSV columns.
              </p>
            </div>
          </div>
        </section>

        {/* CHAPTER 02: The Convergence */}
        <section id="ch-convergence" className="kage-chapter-section">
          <header className="kage-chapter-header">
            <div className="kage-chapter-meta">
              <span className="meta-num">02</span>
              <span className="meta-slash">//</span>
              <span className="meta-tag">THE CONVERGENCE</span>
            </div>
            <h2 className="kage-chapter-title">
              6 ML Models <span className="serif-accent">Compared Side by Side</span>
            </h2>
            <p className="kage-chapter-desc">
              Instead of relying on one model, ElectroBill trains all six and picks the one
              that scores highest on your specific data.
            </p>
          </header>

          <div className="kage-models-grid">
            {ML_MODELS.map((model, idx) => (
              <div key={idx} className="kage-model-card">
                <div>
                  <div className="kage-model-top">
                    <span className="kage-model-type">{model.type}</span>
                    <span className="kage-model-badge">{model.badge}</span>
                  </div>
                  <h3 className="kage-model-name">{model.name}</h3>
                  <p className="kage-model-desc">{model.desc}</p>
                </div>
                <div className="kage-model-metric">
                  <Cpu size={14} />
                  <span>{model.metric}</span>
                </div>
              </div>
            ))}
          </div>

          <div className="kage-tournament-banner">
            <div className="kage-tournament-left">
              <Sparkles size={20} />
              <span>
                <strong>Model Selection:</strong> Evaluates R², MAE, RMSE, MAPE, and 5-fold cross-validation
                alongside an OLS statistical summary to pick the best model for your data.
              </span>
            </div>
            <span className="kage-tournament-tag">R² SCORED</span>
          </div>
        </section>

        {/* CHAPTER 03: Dual Modality */}
        <section id="ch-modality" className="kage-chapter-section">
          <header className="kage-chapter-header">
            <div className="kage-chapter-meta">
              <span className="meta-num">03</span>
              <span className="meta-slash">//</span>
              <span className="meta-tag">DUAL MODALITY</span>
            </div>
            <h2 className="kage-chapter-title">
              Built for Homes <span className="serif-accent">and Factories</span>
            </h2>
            <p className="kage-chapter-desc">
              Two modes with different billing logic. Residential uses slab-based tariffs.
              Industrial handles ToD rates, demand charges, and power factor penalties.
            </p>
          </header>

          <div className="kage-mode-grid">
            {/* Residential Mode Card */}
            <div
              className="kage-mode-card residential"
              onClick={() => handleSelect('residential')}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => e.key === 'Enter' && handleSelect('residential')}
            >
              <div>
                <div className="kage-mode-header">
                  <div className="kage-mode-icon">
                    <Home size={30} />
                  </div>
                  <span className="kage-mode-badge">RESIDENTIAL SUITE</span>
                </div>
                <h3 className="kage-mode-title">Residential Mode</h3>
                <p className="kage-mode-desc">
                  For apartments and houses billed on progressive slab tariffs.
                </p>

                <ul className="kage-mode-bullets">
                  <li>
                    <CheckCircle2 size={16} />
                    <span>Tiered slab tariff calculation (0-100, 101-300, 300+ units)</span>
                  </li>
                  <li>
                    <CheckCircle2 size={16} />
                    <span>Room & appliance consumption breakdown (HVAC, lighting, appliances)</span>
                  </li>
                  <li>
                    <CheckCircle2 size={16} />
                    <span>Personalized energy-saving recommendations with rupees saved</span>
                  </li>
                </ul>
              </div>

              <div className="kage-mode-action">
                <span>Start Residential</span>
                <ArrowRight size={16} />
              </div>
            </div>

            {/* Industrial Mode Card */}
            <div
              className="kage-mode-card industrial"
              onClick={() => handleSelect('industrial')}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => e.key === 'Enter' && handleSelect('industrial')}
            >
              <div>
                <div className="kage-mode-header">
                  <div className="kage-mode-icon">
                    <Factory size={30} />
                  </div>
                  <span className="kage-mode-badge">INDUSTRIAL FACILITY</span>
                </div>
                <h3 className="kage-mode-title">Industrial Mode</h3>
                <p className="kage-mode-desc">
                  For factories and commercial facilities with high connected loads and complex billing.
                </p>

                <ul className="kage-mode-bullets">
                  <li>
                    <CheckCircle2 size={16} />
                    <span>Time-of-Day (ToD) tariff optimization (Normal, Peak, Off-Peak)</span>
                  </li>
                  <li>
                    <CheckCircle2 size={16} />
                    <span>Maximum Demand Indicator (MDI / kVA) penalty suppression</span>
                  </li>
                  <li>
                    <CheckCircle2 size={16} />
                    <span>Power Factor monitoring & capacitor bank calibration</span>
                  </li>
                </ul>
              </div>

              <div className="kage-mode-action">
                <span>Start Industrial</span>
                <ArrowRight size={16} />
              </div>
            </div>
          </div>
        </section>

        {/* CHAPTER 04: Specs & Resolution */}
        <section id="ch-resolution" className="kage-chapter-section">
          <header className="kage-chapter-header">
            <div className="kage-chapter-meta">
              <span className="meta-num">04</span>
              <span className="meta-slash">//</span>
              <span className="meta-tag">RESOLUTION</span>
            </div>
            <h2 className="kage-chapter-title">
              Specifications & <span className="serif-accent">Frequently Asked Questions</span>
            </h2>
            <p className="kage-chapter-desc">
              How the models work, data security, supported formats, and billing modes.
            </p>
          </header>

          <div className="kage-faq-list">
            {FAQ_DATA.map((item, i) => (
              <div
                key={i}
                className={`kage-faq-item ${openFaq === i ? 'open' : ''}`}
              >
                <LiquidGlassButton
                  variant="glassDark"
                  fullWidth
                  wrap
                  justifyContent="space-between"
                  rounded={20}
                  padding="18px 22px"
                  stroke={{ width: 1, type: 'solid', color: 'rgba(255,255,255,0.08)' }}
                  className="kage-faq-trigger"
                  onClick={() => setOpenFaq(openFaq === i ? null : i)}
                  aria-expanded={openFaq === i}
                >
                  <span>{item.q}</span>
                  <span className="kage-faq-icon">
                    <Plus size={16} />
                  </span>
                </LiquidGlassButton>
                {openFaq === i && (
                  <div className="kage-faq-content">
                    <p>{item.a}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* Epilogue CTA */}
        <section className="kage-epilogue-card">
          <h3>
            Ready to Predict Your <span className="serif-accent">Next Bill?</span>
          </h3>
          <p>
            Upload your CSV and get a prediction across 6 ML models in under 30 seconds.
          </p>
          <div className="kage-epilogue-ctas">
            <LiquidGlassButton
              variant="primaryDark"
              size="lg"
              rounded={28}
              onClick={() => handleSelect('residential')}
            >
              <span>Get Started Free</span>
              <ArrowRight size={16} />
            </LiquidGlassButton>
            <LiquidGlassButton
              variant="glassDark"
              size="lg"
              rounded={28}
              onClick={() => handleSelect('industrial')}
            >
              <span>Industrial Facility Mode</span>
            </LiquidGlassButton>
          </div>
        </section>
      </main>

      {/* Editorial Footer */}
      <footer className="kage-footer">
        <div className="kage-footer-brand">
          <Zap size={18} color="#10B981" />
          <span>ElectroBill Predictor</span>
        </div>

        <div className="kage-footer-status">
          <span className="kage-footer-status-dot" />
          <span>SYSTEM ONLINE</span>
        </div>

        <nav className="kage-footer-nav" aria-label="Footer Navigation">
          <Link to="/about">About Us</Link>
          <Link to="/contact">Contact Us</Link>
          <Link to="/faq">FAQ</Link>
          <Link to="/disclaimer">Disclaimer</Link>
          <Link to="/privacy">Privacy Policy</Link>
          <Link to="/terms">Terms</Link>
        </nav>

        <div className="kage-footer-copy">
          Built with React, Flask, Scikit-Learn & Supabase
        </div>
      </footer>
    </div>
  );
}
