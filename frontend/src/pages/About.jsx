import { ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import LiquidGlassButton from '../components/LiquidGlassButton';

export default function About() {
  const navigate = useNavigate();

  return (
    <div style={{
      maxWidth: 720,
      margin: '0 auto',
      padding: '48px 24px',
      fontFamily: 'Inter, sans-serif',
      color: '#1A1A2E',
      lineHeight: 1.7,
    }}>
      <LiquidGlassButton
        variant="secondary"
        size="sm"
        rounded={24}
        onClick={() => navigate(-1)}
        style={{ marginBottom: 32 }}
      >
        <ArrowLeft size={16} />
        Back
      </LiquidGlassButton>

      <h1 style={{ fontSize: '2rem', fontWeight: 700, marginBottom: 8 }}>About Us</h1>
      <p style={{ color: '#64748B', marginBottom: 32 }}>Transparent electricity forecasting and tariff analytics</p>

      <section style={{ marginBottom: 28 }}>
        <h2 style={{ fontSize: '1.15rem', fontWeight: 600, marginBottom: 8 }}>What is ElectroBill?</h2>
        <p>
          ElectroBill is an electricity forecasting application designed to help households and commercial facilities understand and anticipate their energy costs. By analyzing historical billing data uploaded as CSV, the platform trains and evaluates six regression models to project upcoming monthly consumption and billing totals.
        </p>
      </section>

      <section style={{ marginBottom: 28 }}>
        <h2 style={{ fontSize: '1.15rem', fontWeight: 600, marginBottom: 8 }}>Core Capabilities</h2>
        <p>
          Unlike static calculators that use single flat unit rates, ElectroBill accommodates real-world billing structures:
        </p>
        <ul style={{ paddingLeft: 20, marginTop: 8 }}>
          <li><strong>Residential Slabs:</strong> Accounts for multi-tier progressive slabs (e.g. 0-100, 101-200, 201-400, 400+ units) across cities like Delhi, Mumbai, Bangalore, and Jaipur.</li>
          <li><strong>Industrial Facilities:</strong> Evaluates Time-of-Day (ToD) peak/off-peak rates, maximum demand (kVA) indicators, and power factor penalty thresholds.</li>
          <li><strong>Multi-Model Tournament:</strong> Trains Linear Regression, Ridge, Lasso, Support Vector Regressors, Random Forests, and Gradient Boosting to find the model with the lowest prediction error on your specific dataset.</li>
        </ul>
      </section>

      <section style={{ marginBottom: 28 }}>
        <h2 style={{ fontSize: '1.15rem', fontWeight: 600, marginBottom: 8 }}>Privacy & Architecture</h2>
        <p>
          ElectroBill operates with complete transparency. Uploaded data is processed directly for training and prediction. When connected with Supabase, data is secured via PostgreSQL Row Level Security (RLS) so only authenticated users can access their records.
        </p>
      </section>
    </div>
  );
}

