import { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { getMetrics } from '../api/api';
import {
  LineChart, Line, BarChart, Bar, XAxis, YAxis,
  CartesianGrid, Tooltip, ResponsiveContainer, Area, AreaChart
} from 'recharts';
import {
  Zap, IndianRupee, Thermometer, TrendingUp,
  TrendingDown, ArrowRight, RotateCcw
} from 'lucide-react';
import toast from 'react-hot-toast';
import LiquidGlassButton from '../components/LiquidGlassButton';

const CHART_COLORS = {
  indigo: '#10B981',
  green: '#3ECFB4',
  amber: '#E5A54B',
  red: '#E5574F',
  purple: '#0EA5E9',
  muted: '#9E9EB0',
};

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

function KPICard({ label, value, trend, trendValue, icon: Icon, color }) {
  return (
    <div className="kpi-card">
      <div className="kpi-label">
        {Icon && <Icon size={14} color={color || '#9E9EB0'} />}
        {label}
      </div>
      <div className="kpi-value">{value}</div>
      {trend && (
        <div className={`kpi-trend ${trend}`}>
          {trend === 'up' ? <TrendingUp size={14} /> :
           trend === 'down' ? <TrendingDown size={14} /> :
           <ArrowRight size={14} />}
          {trendValue}
        </div>
      )}
    </div>
  );
}

export default function Dashboard() {
  const { mode, data, metrics, setMetrics, clearAllData, activeBillName } = useApp();
  const [chartData, setChartData] = useState([]);

  useEffect(() => {
    let active = true;
    const loadMetrics = async () => {
      try {
        const res = await getMetrics(mode);
        if (!active) return;
        setMetrics(res.data.metrics, mode);
        const gran = res.data.metrics.granularity;
        setChartData(res.data.chart_data.map(d => ({
          ...d,
          date: gran === 'daily' ? d.date : d.date.slice(0, 7),
        })));
      } catch {
        if (active) {
          setChartData([]);
        }
      }
    };
    loadMetrics();
    return () => { active = false; };
  }, [data, mode, setMetrics]);

  const handleClear = async () => {
    if (window.confirm('Clear currently loaded data from workspace?')) {
      await clearAllData();
      setChartData([]);
      toast.success('Workspace reset. Ready for new CSV upload!');
    }
  };

  const formatINR = (val) => `₹${Number(val).toLocaleString('en-IN')}`;

  if (!metrics) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">
            <span className="serif-accent">Dashboard</span>
          </h1>
          <p className="page-subtitle">Upload data from the Data Input page to see analytics</p>
        </div>
        <div className="empty-state">
          <Zap size={64} />
          <h3 style={{ marginTop: 16, marginBottom: 8 }}>No Data Yet</h3>
          <p>Go to <strong>Data Input</strong> to upload your electricity data.</p>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h1 className="page-title">
            <span className="serif-accent">Dashboard</span>
          </h1>
          <p className="page-subtitle">
            {activeBillName && (
              <span style={{ fontWeight: 600, color: 'var(--text-main)', marginRight: 8, background: 'rgba(124, 108, 240, 0.1)', padding: '2px 10px', borderRadius: '999px', fontSize: '0.78rem' }}>
                📄 {activeBillName}
              </span>
            )}
            {mode === 'residential' ? 'Residential' : 'Industrial'}  - {' '}
            {metrics.granularity === 'daily'
              ? `${metrics.total_days} days (${metrics.total_months} months) of data`
              : `${metrics.total_months} months of data`
            }
          </p>
        </div>

        <LiquidGlassButton
          variant="secondary"
          size="sm"
          rounded={28}
          onClick={handleClear}
          title="Clear currently loaded data"
        >
          <RotateCcw size={14} />
          Reset Workspace
        </LiquidGlassButton>
      </div>

      <div className="kpi-grid">
        <KPICard
          label="Avg Monthly kWh"
          value={`${metrics.avg_kwh.toLocaleString('en-IN')} kWh`}
          icon={Zap}
          color={CHART_COLORS.indigo}
          trend={metrics.trend}
          trendValue={`${metrics.trend_pct > 0 ? '+' : ''}${metrics.trend_pct}%`}
        />
        <KPICard
          label="Avg Monthly Bill"
          value={formatINR(metrics.avg_bill)}
          icon={IndianRupee}
          color={CHART_COLORS.green}
        />
        <KPICard
          label="Total Spent"
          value={formatINR(metrics.total_spent)}
          icon={IndianRupee}
          color={CHART_COLORS.amber}
        />
        <KPICard
          label="Effective Rate"
          value={`₹${metrics.effective_rate}/kWh`}
          icon={Thermometer}
          color={CHART_COLORS.purple}
        />
      </div>

      <div className="charts-grid">
        <div className="glass-card">
          <div className="glass-card-title">
            <Zap size={18} color={CHART_COLORS.indigo} />
            kWh Consumption Trend
          </div>
          <ResponsiveContainer width="100%" height={280}>
            <AreaChart data={chartData}>
              <defs>
                <linearGradient id="kwhGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={CHART_COLORS.indigo} stopOpacity={0.18}/>
                  <stop offset="95%" stopColor={CHART_COLORS.indigo} stopOpacity={0.01}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.04)" />
              <XAxis dataKey="date" tick={{ fill: '#9E9EB0', fontSize: 11 }} />
              <YAxis tick={{ fill: '#9E9EB0', fontSize: 11 }} />
              <Tooltip contentStyle={tooltipStyle} />
              <Area type="monotone" dataKey="kwh" stroke={CHART_COLORS.indigo}
                fill="url(#kwhGrad)" strokeWidth={2.5} dot={{ r: 4, fill: '#fff', stroke: CHART_COLORS.indigo, strokeWidth: 2 }} />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="glass-card">
          <div className="glass-card-title">
            <IndianRupee size={18} color={CHART_COLORS.green} />
            Bill Amount Trend
          </div>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.04)" />
              <XAxis dataKey="date" tick={{ fill: '#9E9EB0', fontSize: 11 }} />
              <YAxis tick={{ fill: '#9E9EB0', fontSize: 11 }} />
              <Tooltip contentStyle={tooltipStyle}
                formatter={(val) => [`₹${Number(val).toLocaleString('en-IN')}`, 'Bill']} />
              <Bar dataKey="bill" fill={CHART_COLORS.green} radius={[6, 6, 0, 0]} opacity={0.85} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {chartData[0]?.temperature !== undefined && (
        <div className="glass-card">
          <div className="glass-card-title">
            <Thermometer size={18} color={CHART_COLORS.amber} />
            Temperature vs Consumption
          </div>
          <ResponsiveContainer width="100%" height={280}>
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.04)" />
              <XAxis dataKey="date" tick={{ fill: '#9E9EB0', fontSize: 11 }} />
              <YAxis yAxisId="left" tick={{ fill: '#9E9EB0', fontSize: 11 }} />
              <YAxis yAxisId="right" orientation="right" tick={{ fill: '#9E9EB0', fontSize: 11 }} />
              <Tooltip contentStyle={tooltipStyle} />
              <Line yAxisId="left" type="monotone" dataKey="kwh" stroke={CHART_COLORS.indigo}
                strokeWidth={2.5} dot={{ r: 3, fill: '#fff', stroke: CHART_COLORS.indigo, strokeWidth: 2 }} name="kWh" />
              <Line yAxisId="right" type="monotone" dataKey="temperature" stroke={CHART_COLORS.amber}
                strokeWidth={2.5} dot={{ r: 3, fill: '#fff', stroke: CHART_COLORS.amber, strokeWidth: 2 }} name="Temp °C" />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
