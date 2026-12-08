import { useState } from 'react';
import { ArrowLeft, Plus } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import LiquidGlassButton from '../components/LiquidGlassButton';

const FAQS = [
  {
    q: 'How does ElectroBill predict electricity bills?',
    a: 'ElectroBill trains 6 machine learning models (Linear Regression, Ridge, Lasso, SVR, Random Forest, and Gradient Boosting) using your historical billing records. It evaluates each model via cross-validation and selects the best performer (highest R² score and lowest error) to project your next bill.'
  },
  {
    q: 'What CSV columns are supported or required?',
    a: 'Required columns include date (or year/month), kwh_consumed, and bill_amount. Optional columns like temperature, occupants, AC count, or industrial metrics (e.g. tod_peak_kwh, max_demand_kva, power_factor) are automatically integrated into feature engineering if present.'
  },
  {
    q: 'What is the difference between Residential and Industrial mode?',
    a: 'Residential mode calculates bills using progressive slab tariffs and breaks down appliance consumption. Industrial mode accounts for Time-of-Day (ToD) tariffs, maximum demand indicators (kVA), power factor penalties, and operational shift variations.'
  },
  {
    q: 'Which cities and tariff systems are supported?',
    a: 'The system includes default tariff structures and city-specific slab presets for Delhi, Mumbai, Bangalore, and Jaipur. You can also specify custom slab parameters.'
  },
  {
    q: 'Is my uploaded electricity data secure?',
    a: 'Yes. When using a connected Supabase database, all records are protected by PostgreSQL Row Level Security (RLS) policies. Only your authenticated session can access your data. Without Supabase, data remains strictly inside your local browser session.'
  },
  {
    q: 'Can I download sample datasets to test the platform?',
    a: 'Yes. Pre-configured 18-month and 24-month sample CSV datasets for both residential households and industrial facilities are available directly from the Data Input page.'
  }
];

export default function FAQ() {
  const navigate = useNavigate();
  const [openIndex, setOpenIndex] = useState(null);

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

      <h1 style={{ fontSize: '2rem', fontWeight: 700, marginBottom: 8 }}>Frequently Asked Questions</h1>
      <p style={{ color: '#64748B', marginBottom: 32 }}>Everything you need to know about models, schemas, and tariffs</p>

      <div style={{ display: 'grid', gap: 12 }}>
        {FAQS.map((item, idx) => {
          const isOpen = openIndex === idx;
          return (
            <div
              key={idx}
              style={{
                border: '1px solid rgba(0, 0, 0, 0.08)',
                borderRadius: 10,
                background: '#FFFFFF',
                overflow: 'hidden',
              }}
            >
              <LiquidGlassButton
                variant="ghost"
                fullWidth
                wrap
                justifyContent="space-between"
                padding="16px 20px"
                rounded={12}
                stroke={{ width: 0 }}
                font={{ fontSize: '1rem', fontWeight: 600 }}
                onClick={() => setOpenIndex(isOpen ? null : idx)}
              >
                <span>{item.q}</span>
                <Plus
                  size={18}
                  style={{
                    transform: isOpen ? 'rotate(45deg)' : 'none',
                    transition: 'transform 0.2s ease',
                    flexShrink: 0,
                    marginLeft: 12,
                    color: '#10B981',
                  }}
                />
              </LiquidGlassButton>
              {isOpen && (
                <div style={{
                  padding: '0 20px 18px 20px',
                  color: '#475569',
                  fontSize: '0.92rem',
                  borderTop: '1px solid rgba(0, 0, 0, 0.04)',
                  paddingTop: 14,
                }}>
                  {item.a}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

