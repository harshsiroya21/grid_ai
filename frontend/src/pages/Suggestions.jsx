import { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { getSuggestions } from '../api/api';
import { Lightbulb, AlertTriangle, TrendingDown, Leaf, Cpu } from 'lucide-react';

const PRIORITY_ICONS = {
  high: AlertTriangle,
  medium: Lightbulb,
  low: Leaf,
};

export default function Suggestions() {
  const { mode, data, suggestions, setSuggestions } = useApp();
  const [meta, setMeta] = useState({
    method: null,
    modelUsed: null,
    topDrivers: [],
    estimatedTotal: null,
  });

  useEffect(() => {
    let active = true;
    const activeMode = mode || 'residential';
    const loadSuggestions = async () => {
      try {
        const res = await getSuggestions(activeMode);
        if (active) {
          setSuggestions(res.data.suggestions, activeMode);
          setMeta({
            method: res.data.method || null,
            modelUsed: res.data.model_used || null,
            topDrivers: res.data.top_drivers || [],
            estimatedTotal: res.data.estimated_total_savings || null,
          });
        }
      } catch {
        if (active) {
          setMeta({
            method: null,
            modelUsed: null,
            topDrivers: [],
            estimatedTotal: null,
          });
        }
      }
    };
    loadSuggestions();
    return () => { active = false; };
  }, [mode, data, setSuggestions]);

  if (!suggestions || suggestions.length === 0) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">
            Saving <span className="serif-accent">Suggestions</span>
          </h1>
          <p className="page-subtitle">Upload data to get personalized saving tips</p>
        </div>
        <div className="empty-state">
          <Lightbulb size={64} />
          <h3 style={{ marginTop: 16 }}>No Suggestions Yet</h3>
          <p>Upload your electricity data first to receive personalized saving tips.</p>
        </div>
      </div>
    );
  }

  const highCount = suggestions.filter(s => s.priority === 'high').length;
  const medCount = suggestions.filter(s => s.priority === 'medium').length;

  const formatINR = (val) => `₹${Number(val).toLocaleString('en-IN')}`;
  const potentialSavingsLabel = meta.estimatedTotal?.estimate
    ? `~${formatINR(meta.estimatedTotal.estimate)}/mo`
    : (mode === 'industrial' ? 'See tip estimates' : 'See tip estimates');

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h1 className="page-title">
            Saving <span className="serif-accent">Suggestions</span>
          </h1>
          <p className="page-subtitle">
            {suggestions.length} tips found - {highCount} high priority, {medCount} medium
          </p>
        </div>

        {meta.method === 'ml_hybrid' && meta.modelUsed && (
          <span className="status-badge success" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <Cpu size={14} />
            ML-Driven ({meta.modelUsed})
          </span>
        )}
      </div>

      <div className="kpi-grid" style={{ marginBottom: 'var(--space-2xl)' }}>
        <div className="kpi-card">
          <div className="kpi-label"><AlertTriangle size={14} color="#E5574F" /> High Priority</div>
          <div className="kpi-value">{highCount}</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label"><Lightbulb size={14} color="#E5A54B" /> Medium Priority</div>
          <div className="kpi-value">{medCount}</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label"><TrendingDown size={14} color="#3ECFB4" /> Potential Savings</div>
          <div className="kpi-value" style={{ fontSize: '1.2rem', color: 'var(--color-accent-teal)' }}>
            {potentialSavingsLabel}
          </div>
          {meta.estimatedTotal?.min != null && meta.estimatedTotal?.max != null && (
            <div className="kpi-trend" style={{ color: '#7A7A8C', fontSize: '0.74rem' }}>
              Range: {formatINR(meta.estimatedTotal.min)} - {formatINR(meta.estimatedTotal.max)}/mo
            </div>
          )}
        </div>
      </div>

      {meta.topDrivers.length > 0 && (
        <div className="glass-card" style={{ marginBottom: 'var(--space-xl)', padding: '16px 20px' }}>
          <div style={{ fontSize: '0.78rem', fontWeight: 600, color: '#64748B', marginBottom: '10px', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            Top ML Cost Drivers in Your CSV
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            {meta.topDrivers.map((d) => (
              <span
                key={d.feature}
                style={{
                  fontSize: '0.78rem',
                  fontWeight: 500,
                  padding: '4px 10px',
                  borderRadius: '6px',
                  background: 'rgba(16, 185, 129, 0.08)',
                  border: '1px solid rgba(16, 185, 129, 0.2)',
                  color: '#059669',
                }}
              >
                {d.feature.replace(/_/g, ' ')}: {(d.importance * 100).toFixed(1)}%
              </span>
            ))}
          </div>
        </div>
      )}

      {suggestions.map((s) => {
        const Icon = PRIORITY_ICONS[s.priority] || Lightbulb;
        return (
          <div key={s.id} className={`suggestion-card ${s.priority}`}>
            <div style={{ flexShrink: 0, marginTop: 2 }}>
              <Icon size={20}
                color={s.priority === 'high' ? '#E5574F' : s.priority === 'medium' ? '#E5A54B' : '#10B981'}
              />
            </div>
            <div style={{ flex: 1 }}>
              <div className="suggestion-title">{s.title}</div>
              <div className="suggestion-desc">{s.description}</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '10px', marginTop: '6px' }}>
                <div className="suggestion-savings" style={{ marginTop: 0 }}>
                  Estimated savings: {s.savings}
                </div>
                {s.source && (
                  <span style={{ fontSize: '0.72rem', color: '#64748B', background: 'rgba(100,116,139,0.08)', padding: '2px 8px', borderRadius: '4px' }}>
                    {s.source}
                    {s.importance_pct != null ? ` (${s.importance_pct}% weight)` : ''}
                  </span>
                )}
              </div>
            </div>
            <span className={`status-badge ${s.priority === 'high' ? 'error' : s.priority === 'medium' ? 'warning' : 'success'}`}>
              {s.priority}
            </span>
          </div>
        );
      })}
    </div>
  );
}
