import { ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import LiquidGlassButton from '../components/LiquidGlassButton';

export default function Disclaimer() {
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

      <h1 style={{ fontSize: '2rem', fontWeight: 700, marginBottom: 8 }}>Disclaimer</h1>
      <p style={{ color: '#64748B', marginBottom: 32 }}>Important operational and estimation disclosures</p>

      <section style={{ marginBottom: 28 }}>
        <h2 style={{ fontSize: '1.15rem', fontWeight: 600, marginBottom: 8 }}>1. Estimation & Predictive Model Limits</h2>
        <p>
          ElectroBill produces bill projections based on statistical machine learning models trained on the historical data you provide. These projections are mathematical approximations intended for planning and budgeting assistance. They do not constitute a legal or contractual guarantee of future utility bills.
        </p>
      </section>

      <section style={{ marginBottom: 28 }}>
        <h2 style={{ fontSize: '1.15rem', fontWeight: 600, marginBottom: 8 }}>2. Utility Tariffs and Regulatory Variations</h2>
        <p>
          Electricity distribution companies periodically revise tariff slabs, fuel adjustment charges (FAC/FPPCA), fixed load fees, municipal duties, and meter rentals. While ElectroBill models standard residential slab structures and Time-of-Day pricing, actual charges may vary based on regulatory orders from state electricity regulatory commissions (SERCs) or local distribution utilities.
        </p>
      </section>

      <section style={{ marginBottom: 28 }}>
        <h2 style={{ fontSize: '1.15rem', fontWeight: 600, marginBottom: 8 }}>3. Data Input Accuracy</h2>
        <p>
          The precision of model convergence and forecast outputs depends directly on the quality, consistency, and completeness of the uploaded CSV records. Incomplete historical readings or unrecorded changes in connected load will affect prediction accuracy.
        </p>
      </section>

      <section style={{ marginBottom: 28 }}>
        <h2 style={{ fontSize: '1.15rem', fontWeight: 600, marginBottom: 8 }}>4. No Financial or Commercial Liability</h2>
        <p>
          ElectroBill and its contributors assume no liability for discrepancies between actual utility invoices and platform estimates, nor for commercial, industrial, or domestic budgeting decisions made based on forecast outputs.
        </p>
      </section>
    </div>
  );
}

