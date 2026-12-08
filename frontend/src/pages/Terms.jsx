import { ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import LiquidGlassButton from '../components/LiquidGlassButton';

export default function Terms() {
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

      <h1 style={{ fontSize: '2rem', fontWeight: 700, marginBottom: 8 }}>Terms and Conditions</h1>
      <p style={{ color: '#64748B', marginBottom: 32 }}>Last updated: November 2026</p>

      <section style={{ marginBottom: 28 }}>
        <h2 style={{ fontSize: '1.15rem', fontWeight: 600, marginBottom: 8 }}>1. Service Description</h2>
        <p>ElectroBill is an electricity bill prediction tool. You upload historical billing data as CSV, and the system trains machine learning models to estimate your next bill. Predictions are statistical estimates, not guarantees.</p>
      </section>

      <section style={{ marginBottom: 28 }}>
        <h2 style={{ fontSize: '1.15rem', fontWeight: 600, marginBottom: 8 }}>2. Accuracy Disclaimer</h2>
        <p>Predictions are based on your historical data and statistical models. Actual bills depend on your electricity provider's tariff structure, which may change. ElectroBill is not liable for differences between predicted and actual bills.</p>
      </section>

      <section style={{ marginBottom: 28 }}>
        <h2 style={{ fontSize: '1.15rem', fontWeight: 600, marginBottom: 8 }}>3. User Responsibilities</h2>
        <p>You are responsible for the accuracy of the data you upload. Do not upload data belonging to someone else without their permission. Do not attempt to misuse the service or overload the system.</p>
      </section>

      <section style={{ marginBottom: 28 }}>
        <h2 style={{ fontSize: '1.15rem', fontWeight: 600, marginBottom: 8 }}>4. Data Ownership</h2>
        <p>You own the data you upload. We do not claim ownership of your electricity data. We process it only to provide predictions within the application.</p>
      </section>

      <section style={{ marginBottom: 28 }}>
        <h2 style={{ fontSize: '1.15rem', fontWeight: 600, marginBottom: 8 }}>5. Availability</h2>
        <p>We aim to keep the service running but do not guarantee 100% uptime. The service may be temporarily unavailable for maintenance or updates.</p>
      </section>

      <section style={{ marginBottom: 28 }}>
        <h2 style={{ fontSize: '1.15rem', fontWeight: 600, marginBottom: 8 }}>6. Limitation of Liability</h2>
        <p>ElectroBill is provided as-is. We are not liable for any direct, indirect, or consequential damages arising from your use of the service or reliance on its predictions.</p>
      </section>

      <section style={{ marginBottom: 28 }}>
        <h2 style={{ fontSize: '1.15rem', fontWeight: 600, marginBottom: 8 }}>7. Changes to Terms</h2>
        <p>We may update these terms. Continued use of the service after changes constitutes acceptance of the updated terms.</p>
      </section>
    </div>
  );
}

