import { useState } from 'react';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { predict } from '../api/api';
import { savePredictionToDatabase } from '../api/supabaseClient';
import toast from 'react-hot-toast';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell, Legend
} from 'recharts';
import { TrendingUp, IndianRupee, Cpu, Target, History, ShieldCheck } from 'lucide-react';
import LiquidGlassButton from '../components/LiquidGlassButton';

const COLORS = ['#10B981', '#3ECFB4', '#E5A54B', '#E5574F', '#0EA5E9', '#34D399', '#5BC4B0'];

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

/* Shorten long feature names for display */
const FEATURE_LABELS = {
  kwh_per_sqft: 'kWh/sqft',
  kwh_consumed: 'kWh Used',
  rolling_avg_3m: '3-month Avg',
  max_temperature: 'Max Temp',
  avg_temperature: 'Avg Temp',
  per_capita_kwh: 'Per Capita kWh',
  prev_month_kwh: 'Prev Month kWh',
  temp_squared: 'Temp²',
  ac_count_x_temp: 'AC × Temp',
  num_occupants: 'Occupants',
  num_acs: 'No. of ACs',
  num_fans: 'No. of Fans',
  num_lights: 'No. of Lights',
  area_sqft: 'Area (sqft)',
  growth_rate: 'Growth Rate',
  humidity_pct: 'Humidity',
  geyser_minutes: 'Geyser (min)',
  is_summer: 'Summer',
  is_winter: 'Winter',
  month: 'Month',
  quarter: 'Quarter',
  is_weekend: 'Weekend',
  kwh_per_day: 'kWh/Day',
  ac_used: 'AC Used',
  washing_machine_loads: 'Washing Machine',
  min_temperature: 'Min Temp',
};

function shortenFeature(name) {
  return FEATURE_LABELS[name] || name.replace(/_/g, ' ');
}

/* Custom compact pie label - only shows on large slices */
function renderPieLabel({ cx, cy, midAngle, outerRadius, percent, feature }) {
  if (percent < 0.08) return null; // Hide labels for slices < 8%
  const RADIAN = Math.PI / 180;
  const radius = outerRadius + 22;
  const x = cx + radius * Math.cos(-midAngle * RADIAN);
  const y = cy + radius * Math.sin(-midAngle * RADIAN);

  return (
    <text
      x={x} y={y}
      fill="#7A7A8C"
      textAnchor={x > cx ? 'start' : 'end'}
      dominantBaseline="central"
      fontSize={11}
      fontFamily="Inter, sans-serif"
    >
      {shortenFeature(feature)} {(percent * 100).toFixed(0)}%
    </text>
  );
}

/* Custom legend formatter - shows % for every feature */
function renderLegendValue(value, entry) {
  const pct = entry?.payload?.importance;
  const label = shortenFeature(value);
  return (
    <span style={{ color: '#2D2D44', fontSize: '0.78rem' }}>
      {label} <span style={{ color: '#9E9EB0' }}>({(pct * 100).toFixed(1)}%)</span>
    </span>
  );
}

/* Custom pie tooltip */
function PieTooltipContent({ active, payload }) {
  if (!active || !payload?.length) return null;
  const item = payload[0];
  return (
    <div style={tooltipStyle}>
      <div style={{ padding: '8px 12px' }}>
        <span style={{ fontWeight: 600 }}>{shortenFeature(item.name)}</span>
        <br />
        <span style={{ color: '#10B981' }}>
          {(item.value * 100).toFixed(1)}% importance
        </span>
      </div>
    </div>
  );
}

export default function Prediction() {
  const { mode, setPredictions, setModelResults, setPredictionHistoryOpen } = useApp();
  const { user } = useAuth();
  const [rawResult, setRawResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [savedToDb, setSavedToDb] = useState(false);

  const result = rawResult?.mode === (mode || 'residential') ? rawResult : null;

  const runPrediction = async () => {
    const activeMode = mode || 'residential';
    setLoading(true);
    setSavedToDb(false);
    try {
      const res = await predict(activeMode);
      setRawResult(res.data);
      setPredictions(res.data.predictions, activeMode);
      setModelResults(res.data.model_comparison, activeMode);
      toast.success(`Best model: ${res.data.best_model} (${res.data.best_accuracy}% accurate)`);

      // Auto-save to Supabase PostgreSQL database
      if (user) {
        try {
          const firstPred = Array.isArray(res.data.predictions) ? res.data.predictions[0] : res.data.predictions;
          const predAmount = firstPred?.predicted_bill || 0;
          await savePredictionToDatabase({
            user_id: user.id,
            mode: res.data.mode || mode || 'residential',
            predicted_amount: predAmount,
            confidence_lower: firstPred?.confidence_interval?.[0] || null,
            confidence_upper: firstPred?.confidence_interval?.[1] || null,
            granularity: res.data.granularity || 'monthly',
            best_model: res.data.best_model,
            input_features: firstPred || {},
            full_results: res.data,
          });
          setSavedToDb(true);
        } catch (dbErr) {
          console.warn('Auto-save to DB:', dbErr);
        }
      }
    } catch (err) {
      toast.error(err.response?.data?.error || 'Prediction failed. Upload data first.');
    }
    setLoading(false);
  };

  const formatINR = (val) => `₹${Number(val).toLocaleString('en-IN')}`;

  const isDaily = result?.granularity === 'daily';

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">
          Bill <span className="serif-accent">Prediction</span>
        </h1>
        <p className="page-subtitle">Train ML models and predict your next electricity bill</p>
      </div>

      <div className="glass-card" style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '14px' }}>
        <LiquidGlassButton
          variant="primary"
          size="lg"
          rounded={28}
          onClick={runPrediction}
          disabled={loading}
        >
          <Cpu size={20} />
          {loading ? 'Training Models...' : 'Run Prediction'}
        </LiquidGlassButton>

        <LiquidGlassButton
          variant="secondary"
          size="lg"
          rounded={28}
          onClick={() => setPredictionHistoryOpen(true)}
        >
          <History size={18} color="var(--accent-teal)" />
          Prediction History
        </LiquidGlassButton>

        {result && (
          <span className="status-badge success">
            {result.n_rows} rows • {result.n_features} features • {result.model_comparison.length} models trained
            {isDaily && ' • daily → monthly'}
          </span>
        )}

        {savedToDb && (
          <span
            style={{
              marginLeft: 'auto',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              fontSize: '0.78rem',
              fontWeight: 600,
              color: '#059669',
              background: 'rgba(16, 185, 129, 0.1)',
              padding: '6px 14px',
              borderRadius: '999px',
            }}
          >
            <ShieldCheck size={14} />
            Logged in PostgreSQL DB
          </span>
        )}
      </div>

      {result && (
        <>
          <div className="kpi-grid" style={{ marginTop: 'var(--space-xl)' }}>
            <div className="kpi-card">
              <div className="kpi-label"><TrendingUp size={14} color="#3ECFB4" /> Next Month</div>
              <div className="kpi-value">{formatINR(result.predictions[0]?.predicted_bill || 0)}</div>
              {isDaily && result.predictions[0]?.predicted_daily && (
                <div className="kpi-trend" style={{ color: '#9E9EB0', fontSize: '0.75rem' }}>
                  ~{formatINR(result.predictions[0].predicted_daily)}/day × 30
                </div>
              )}
            </div>
            <div className="kpi-card">
              <div className="kpi-label"><Cpu size={14} color="#10B981" /> Best Model</div>
              <div className="kpi-value" style={{ fontSize: '1.2rem' }}>{result.best_model}</div>
              <div className="kpi-trend up">{result.best_accuracy}% accurate</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label"><Target size={14} color="#0EA5E9" /> R² Score</div>
              <div className="kpi-value">{result.model_comparison[0]?.r2}</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label"><IndianRupee size={14} color="#E5A54B" /> MAE</div>
              <div className="kpi-value">{formatINR(result.model_comparison[0]?.mae)}</div>
            </div>
          </div>

          <div className="charts-grid">
            <div className="glass-card">
              <div className="glass-card-title">Model Accuracy Comparison</div>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={result.model_comparison} layout="vertical" margin={{ left: 120 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.04)" />
                  <XAxis type="number" domain={[0, 100]}
                    tick={{ fill: '#9E9EB0', fontSize: 11 }} />
                  <YAxis type="category" dataKey="name" tick={{ fill: '#9E9EB0', fontSize: 11 }} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar dataKey="accuracy" radius={[0, 6, 6, 0]}>
                    {result.model_comparison.map((entry, i) => (
                      <Cell key={i} fill={COLORS[i % COLORS.length]} opacity={0.85} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>

            {result.feature_importance.length > 0 && (
              <div className="glass-card">
                <div className="glass-card-title">Feature Importance</div>
                <ResponsiveContainer width="100%" height={340}>
                  <PieChart>
                    <Pie
                      data={result.feature_importance.slice(0, 7).map(f => ({
                        ...f,
                        shortName: shortenFeature(f.feature),
                      }))}
                      dataKey="importance"
                      nameKey="feature"
                      cx="50%" cy="50%"
                      outerRadius={90}
                      innerRadius={45}
                      paddingAngle={2}
                      label={renderPieLabel}
                    >
                      {result.feature_importance.slice(0, 7).map((_, i) => (
                        <Cell key={i} fill={COLORS[i % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip content={<PieTooltipContent />} />
                    <Legend
                      layout="vertical"
                      align="right"
                      verticalAlign="middle"
                      iconType="circle"
                      iconSize={8}
                      formatter={renderLegendValue}
                      wrapperStyle={{ fontSize: '0.78rem', lineHeight: '1.8' }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          {result.bill_breakdown && (
            <div className="glass-card">
              <div className="glass-card-title">
                <IndianRupee size={18} color="#3ECFB4" />
                Bill Breakdown
              </div>
              {result.bill_breakdown.slab_breakdown && (
                <div className="data-table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Slab</th>
                        <th>Units</th>
                        <th>Rate</th>
                        <th>Cost</th>
                      </tr>
                    </thead>
                    <tbody>
                      {result.bill_breakdown.slab_breakdown.map((s, i) => (
                        <tr key={i}>
                          <td>{s.label}</td>
                          <td>{s.units} kWh</td>
                          <td>₹{s.rate}</td>
                          <td>{formatINR(s.cost)}</td>
                        </tr>
                      ))}
                      <tr style={{ fontWeight: 700 }}>
                        <td colSpan={3}>Total Bill</td>
                        <td>{formatINR(result.bill_breakdown.total_bill)}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              )}
              {result.bill_breakdown.tod_breakdown && (
                <div className="data-table-wrap" style={{ marginTop: 'var(--space-xl)' }}>
                  <table className="data-table">
                    <thead>
                      <tr><th>Component</th><th>Details</th><th>Amount</th></tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td>Peak Energy</td>
                        <td>{result.bill_breakdown.tod_breakdown.peak.kwh} kWh × ₹{result.bill_breakdown.tod_breakdown.peak.rate}</td>
                        <td>{formatINR(result.bill_breakdown.tod_breakdown.peak.cost)}</td>
                      </tr>
                      <tr>
                        <td>Off-Peak Energy</td>
                        <td>{result.bill_breakdown.tod_breakdown.off_peak.kwh} kWh × ₹{result.bill_breakdown.tod_breakdown.off_peak.rate}</td>
                        <td>{formatINR(result.bill_breakdown.tod_breakdown.off_peak.cost)}</td>
                      </tr>
                      <tr>
                        <td>Demand Charges</td>
                        <td>{result.bill_breakdown.contracted_demand} kVA</td>
                        <td>{formatINR(result.bill_breakdown.demand_charges)}</td>
                      </tr>
                      <tr>
                        <td>PF Penalty</td>
                        <td>PF = {result.bill_breakdown.power_factor}</td>
                        <td>{formatINR(result.bill_breakdown.pf_penalty)}</td>
                      </tr>
                      <tr style={{ fontWeight: 700 }}>
                        <td colSpan={2}>Total Bill</td>
                        <td>{formatINR(result.bill_breakdown.total_bill)}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
