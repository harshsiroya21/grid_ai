import { ArrowLeft, Mail, MessageSquare, HelpCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import LiquidGlassButton from '../components/LiquidGlassButton';

export default function Contact() {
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

      <h1 style={{ fontSize: '2rem', fontWeight: 700, marginBottom: 8 }}>Contact Us</h1>
      <p style={{ color: '#64748B', marginBottom: 32 }}>Get in touch for questions, bug reports, or feedback</p>

      <div style={{ display: 'grid', gap: 16, marginBottom: 36 }}>
        <div style={{
          border: '1px solid rgba(0, 0, 0, 0.08)',
          borderRadius: 12,
          padding: 20,
          background: '#FFFFFF',
          display: 'flex',
          gap: 16,
          alignItems: 'flex-start',
        }}>
          <Mail size={22} color="#10B981" style={{ marginTop: 2 }} />
          <div>
            <h3 style={{ fontSize: '1rem', fontWeight: 600, margin: '0 0 4px 0' }}>Email Support</h3>
            <p style={{ margin: '0 0 6px 0', color: '#475569', fontSize: '0.92rem' }}>
              For support inquiries, technical questions, or data privacy requests:
            </p>
            <a href="mailto:support@electrobill.internal" style={{ color: '#10B981', fontWeight: 500, textDecoration: 'none' }}>
              support@electrobill.internal
            </a>
          </div>
        </div>

        <div style={{
          border: '1px solid rgba(0, 0, 0, 0.08)',
          borderRadius: 12,
          padding: 20,
          background: '#FFFFFF',
          display: 'flex',
          gap: 16,
          alignItems: 'flex-start',
        }}>
          <MessageSquare size={22} color="#10B981" style={{ marginTop: 2 }} />
          <div>
            <h3 style={{ fontSize: '1rem', fontWeight: 600, margin: '0 0 4px 0' }}>Issue & Feature Requests</h3>
            <p style={{ margin: '0 0 6px 0', color: '#475569', fontSize: '0.92rem' }}>
              Encountered an issue with CSV parsing or model convergence? Report it directly through our issue tracker.
            </p>
            <span style={{ color: '#64748B', fontSize: '0.9rem' }}>Response time: within 24 to 48 hours</span>
          </div>
        </div>

        <div style={{
          border: '1px solid rgba(0, 0, 0, 0.08)',
          borderRadius: 12,
          padding: 20,
          background: '#FFFFFF',
          display: 'flex',
          gap: 16,
          alignItems: 'flex-start',
        }}>
          <HelpCircle size={22} color="#10B981" style={{ marginTop: 2 }} />
          <div>
            <h3 style={{ fontSize: '1rem', fontWeight: 600, margin: '0 0 4px 0' }}>Frequently Asked Questions</h3>
            <p style={{ margin: '0 0 6px 0', color: '#475569', fontSize: '0.92rem' }}>
              Check our FAQ for answers about supported CSV schemas, city tariff structures, and model evaluations.
            </p>
            <a href="/faq" style={{ color: '#10B981', fontWeight: 500, textDecoration: 'none' }}>
              View FAQ →
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}

