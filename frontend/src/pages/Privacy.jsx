import { ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import LiquidGlassButton from '../components/LiquidGlassButton';

export default function Privacy() {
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

      <h1 style={{ fontSize: '2rem', fontWeight: 700, marginBottom: 8 }}>Privacy Policy</h1>
      <p style={{ color: '#64748B', marginBottom: 32 }}>Last updated: November 2026</p>

      <section style={{ marginBottom: 28 }}>
        <h2 style={{ fontSize: '1.15rem', fontWeight: 600, marginBottom: 8 }}>1. Data We Collect</h2>
        <p>When you upload a CSV file, we process the electricity consumption data it contains (kWh, dates, billing amounts, temperature, and related columns). If you create an account, we store your email address and authentication credentials via Supabase.</p>
      </section>

      <section style={{ marginBottom: 28 }}>
        <h2 style={{ fontSize: '1.15rem', fontWeight: 600, marginBottom: 8 }}>2. How We Use Your Data</h2>
        <p>Your uploaded data is used solely to train machine learning models and generate bill predictions within your session. We do not sell, share, or transfer your data to third parties. We do not use your data to train any external models.</p>
      </section>

      <section style={{ marginBottom: 28 }}>
        <h2 style={{ fontSize: '1.15rem', fontWeight: 600, marginBottom: 8 }}>3. Data Storage</h2>
        <p>If you connect Supabase, your data is stored in a PostgreSQL database with Row Level Security (RLS) enabled. Each user can only access their own records. Without Supabase, data exists only in your browser session and is lost when you close the tab.</p>
      </section>

      <section style={{ marginBottom: 28 }}>
        <h2 style={{ fontSize: '1.15rem', fontWeight: 600, marginBottom: 8 }}>4. Cookies</h2>
        <p>We use essential cookies for authentication sessions only. We do not use tracking cookies, analytics pixels, or advertising cookies.</p>
      </section>

      <section style={{ marginBottom: 28 }}>
        <h2 style={{ fontSize: '1.15rem', fontWeight: 600, marginBottom: 8 }}>5. Data Deletion</h2>
        <p>You can delete your uploaded data and account at any time. Session-only data is automatically cleared when you close the browser. For Supabase-stored data, contact us to request deletion.</p>
      </section>

      <section style={{ marginBottom: 28 }}>
        <h2 style={{ fontSize: '1.15rem', fontWeight: 600, marginBottom: 8 }}>6. Security</h2>
        <p>All data transmission uses HTTPS. Database access is restricted by Supabase Row Level Security policies. We do not store passwords in plain text.</p>
      </section>

      <section style={{ marginBottom: 28 }}>
        <h2 style={{ fontSize: '1.15rem', fontWeight: 600, marginBottom: 8 }}>7. Contact</h2>
        <p>For questions about this privacy policy, reach out via the project repository or email listed on the site.</p>
      </section>
    </div>
  );
}

