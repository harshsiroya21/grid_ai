import { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { compareModels } from '../api/api';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Cell
} from 'recharts';
import { GitCompareArrows } from 'lucide-react';

const COLORS = ['#3ECFB4', '#10B981', '#E5A54B', '#E5574F', '#0EA5E9', '#34D399', '#5BC4B0'];
const RANK_EMOJI = ['🥇', '🥈', '🥉'];

const tooltipStyle = {
  backgroundColor: 'rgba(255, 255, 255, 0.85)',
  backdropFilter: 'blur(12px)',
  border: '1px solid rgba(255,255,255,0.5)',
  borderRadius: '14px',
  color: '#1A1A2E',
  fontFamily: 'Inter, sans-serif',
  fontSize: '0.8rem',
  boxShadow: '0 8px 32px rgba(0,0,0,0.08)',
};

export default function ModelComparison() {
  const { mode, modelResults } = useApp();
  const [fetchedState, setFetchedState] = useState(null);

  useEffect(() => {
    if (modelResults) return;
    let active = true;
    const loadModels = async () => {
      try {
        const res = await compareModels(mode);
        if (active) {
          setFetchedState({ mode, results: res.data.results });
        }
      } catch {}
    };
    loadModels();
    return () => { active = false; };
  }, [mode, modelResults]);

  const data = modelResults || (fetchedState?.mode === mode ? fetchedState.results : null);

  if (!data || !data.length) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">
            Model <span className="serif-accent">Comparison</span>
          </h1>
          <p className="page-subtitle">Run prediction first to compare models</p>
        </div>
        <div className="empty-state">
          <GitCompareArrows size={64} />
          <h3 style={{ marginTop: 16 }}>No Models Trained Yet</h3>
          <p>Go to the <strong>Prediction</strong> page and click "Run Prediction" first.</p>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">
          Model <span className="serif-accent">Comparison</span>
        </h1>
        <p className="page-subtitle">{data.length} models trained and evaluated</p>
      </div>

      <div className="glass-card">
        <div className="glass-card-title">All Models - Ranked</div>
        <div className="data-table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Rank</th>
                <th>Model</th>
                <th>R²</th>
                <th>MAE (₹)</th>
                <th>RMSE (₹)</th>
                <th>MAPE (%)</th>
                <th>Accuracy</th>
                <th>Score</th>
              </tr>
            </thead>
            <tbody>
              {data.map((m, i) => (
                <tr key={m.name} style={i === 0 ? { background: 'rgba(62,207,180,0.08)' } : {}}>
                  <td>
                    <span className={`model-badge rank-${i < 3 ? i + 1 : 'other'}`}>
                      {RANK_EMOJI[i] || `#${i + 1}`}
                    </span>
                  </td>
                  <td style={{ fontFamily: 'var(--font-body)' }}>
                    {m.name}
                    {i === 0 && <span className="status-badge success" style={{ marginLeft: 8 }}>Best</span>}
                  </td>
                  <td>{m.r2}</td>
                  <td>₹{m.mae.toLocaleString('en-IN')}</td>
                  <td>₹{m.rmse.toLocaleString('en-IN')}</td>
                  <td>{m.mape}%</td>
                  <td style={{ color: m.accuracy > 90 ? '#3ECFB4' : m.accuracy > 80 ? '#E5A54B' : '#E5574F' }}>
                    {m.accuracy}%
                  </td>
                  <td>{m.score}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="charts-grid">
        <div className="glass-card">
          <div className="glass-card-title">Accuracy Comparison</div>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={data} layout="vertical" margin={{ left: 120 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.04)" />
              <XAxis type="number" domain={[0, 100]} tick={{ fill: '#9E9EB0', fontSize: 11 }} />
              <YAxis type="category" dataKey="name" tick={{ fill: '#9E9EB0', fontSize: 11 }} />
              <Tooltip contentStyle={tooltipStyle} />
              <Bar dataKey="accuracy" radius={[0, 6, 6, 0]}>
                {data.map((_, i) => (
                  <Cell key={i} fill={COLORS[i % COLORS.length]} opacity={0.85} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="glass-card">
          <div className="glass-card-title">R² Comparison</div>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={data} layout="vertical" margin={{ left: 120 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.04)" />
              <XAxis type="number" domain={[0, 1]} tick={{ fill: '#9E9EB0', fontSize: 11 }} />
              <YAxis type="category" dataKey="name" tick={{ fill: '#9E9EB0', fontSize: 11 }} />
              <Tooltip contentStyle={tooltipStyle} />
              <Bar dataKey="r2" radius={[0, 6, 6, 0]}>
                {data.map((_, i) => (
                  <Cell key={i} fill={COLORS[i % COLORS.length]} opacity={0.85} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
