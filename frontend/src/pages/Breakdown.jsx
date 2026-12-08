import { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { getBreakdown } from '../api/api';
import {
  PieChart, Pie, Cell, Tooltip, ResponsiveContainer,
  BarChart, Bar, XAxis, YAxis, CartesianGrid
} from 'recharts';
import { PieChart as PieIcon, Database, Activity } from 'lucide-react';

const COLORS = ['#10B981', '#3ECFB4', '#E5A54B', '#E5574F', '#0EA5E9',
  '#34D399', '#5BC4B0', '#84CC16', '#F97316', '#8B5CF6'];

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

function StatCard({ label, value, sub, color }) {
  return (
    <div style={{
      background: 'rgba(255,255,255,0.6)', borderRadius: 14,
      padding: '16px 20px', border: '1px solid rgba(0,0,0,0.05)',
      minWidth: 160, flex: '1 1 160px',
    }}>
      <div style={{ fontSize: '0.75rem', color: '#7A7A8C', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
        {label}
      </div>
      <div style={{ fontSize: '1.35rem', fontWeight: 700, color: color || '#1A1A2E', marginTop: 4 }}>
        {value}
      </div>
      {sub && <div style={{ fontSize: '0.75rem', color: '#94A3B8', marginTop: 2 }}>{sub}</div>}
    </div>
  );
}

export default function Breakdown() {
  const { mode } = useApp();
  const [data, setData] = useState(null);

  useEffect(() => {
    let active = true;
    const loadBreakdown = async () => {
      try {
        const res = await getBreakdown(mode || 'residential');
        if (active) {
          setData(res.data);
        }
      } catch {}
    };
    loadBreakdown();
    return () => { active = false; };
  }, [mode]);

  if (!data) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">
            Consumption <span className="serif-accent">Breakdown</span>
          </h1>
          <p className="page-subtitle">Loading breakdown data...</p>
        </div>
      </div>
    );
  }

  const items = data.appliances || data.machines || [];
  const isResidential = !!data.appliances;
  const isDataDriven = data.data_driven === true;
  const stats = data.operational_stats || {};

  // Group by category for pie chart
  const categoryMap = {};
  items.forEach(item => {
    if (!categoryMap[item.category]) categoryMap[item.category] = 0;
    categoryMap[item.category] += item.monthly_kwh;
  });
  const pieData = Object.entries(categoryMap)
    .map(([name, value]) => ({ name, value: Math.round(value) }))
    .sort((a, b) => b.value - a.value);

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">
          {isResidential ? 'Appliance' : 'Energy'}{' '}
          <span className="serif-accent">Breakdown</span>
        </h1>
        <p className="page-subtitle">
          Total: {data.total_kwh?.toLocaleString('en-IN')} kWh
          {isDataDriven
            ? ` across ${data.n_days} days (actual: ${data.total_actual_kwh?.toLocaleString('en-IN')} kWh from CSV)`
            : data.total_standby_kwh ? ` (${data.total_standby_kwh} kWh standby)` : ''
          }
        </p>
      </div>

      {/* Data source badge */}
      {isDataDriven && (
        <div style={{
          display: 'inline-flex', alignItems: 'center', gap: 8,
          padding: '8px 20px', borderRadius: 9999,
          background: 'rgba(62,207,180,0.08)', border: '1px solid rgba(62,207,180,0.2)',
          color: '#2AAE94', fontSize: '0.82rem', fontWeight: 600, marginBottom: 24,
        }}>
          <Database size={14} />
          Data-driven breakdown from your uploaded CSV
        </div>
      )}

      {/* Operational stats for industrial */}
      {isDataDriven && !isResidential && Object.keys(stats).length > 0 && (
        <div className="glass-card" style={{ marginBottom: 24 }}>
          <div className="glass-card-title">
            <Activity size={18} color="#10B981" />
            Operational Insights
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>
            {stats.avg_daily_operating_hours != null && (
              <StatCard label="Avg Daily Hours" value={`${stats.avg_daily_operating_hours}h`}
                sub={`${stats.total_operating_hours?.toLocaleString('en-IN')}h total`} color="#6366F1" />
            )}
            {stats.uptime_pct != null && (
              <StatCard label="Uptime" value={`${stats.uptime_pct}%`}
                sub={`${stats.avg_daily_downtime}h avg downtime/day`}
                color={stats.uptime_pct > 90 ? '#22C55E' : '#F59E0B'} />
            )}
            {stats.avg_shifts_per_day != null && (
              <StatCard label="Avg Shifts/Day" value={stats.avg_shifts_per_day}
                sub={stats.shift_distribution
                  ? Object.entries(stats.shift_distribution).map(([k, v]) => `${k}: ${v}d`).join(' · ')
                  : ''}
                color="#A855F7" />
            )}
            {stats.demand_utilization_pct != null && (
              <StatCard label="Demand Utilization" value={`${stats.demand_utilization_pct}%`}
                sub={`${stats.avg_demand_kva} avg / ${stats.contracted_demand_kva} contracted kVA`}
                color={stats.demand_utilization_pct > 100 ? '#EF4444' : '#3ECFB4'} />
            )}
            {stats.avg_power_factor != null && (
              <StatCard label="Avg Power Factor" value={stats.avg_power_factor}
                sub={`Min: ${stats.min_power_factor} · ${stats.days_below_090_pf} days below 0.90`}
                color={stats.avg_power_factor >= 0.90 ? '#22C55E' : '#EF4444'} />
            )}
            {stats.total_pf_penalty != null && stats.total_pf_penalty > 0 && (
              <StatCard label="PF Penalty" value={`₹${stats.total_pf_penalty.toLocaleString('en-IN')}`}
                sub="Total penalty charges" color="#EF4444" />
            )}
            {stats.specific_energy != null && (
              <StatCard label="Specific Energy" value={`${stats.specific_energy} kWh/unit`}
                sub={`${stats.total_production_units?.toLocaleString('en-IN')} units produced`} color="#F59E0B" />
            )}
            {stats.weekend_savings_pct != null && (
              <StatCard label="Weekend Savings" value={`${stats.weekend_savings_pct}%`}
                sub={`WD: ${stats.weekday_avg_kwh} · WE: ${stats.weekend_avg_kwh} kWh/day`} color="#3ECFB4" />
            )}
          </div>
        </div>
      )}

      <div className="charts-grid">
        <div className="glass-card">
          <div className="glass-card-title">
            <PieIcon size={18} color="#0EA5E9" />
            By Category
          </div>
          <ResponsiveContainer width="100%" height={350}>
            <PieChart>
              <Pie
                data={pieData}
                dataKey="value"
                nameKey="name"
                cx="50%" cy="50%"
                outerRadius={120}
                innerRadius={60}
                paddingAngle={2}
                label={({ name, value }) => `${name}: ${value.toLocaleString('en-IN')} kWh`}
              >
                {pieData.map((_, i) => (
                  <Cell key={i} fill={COLORS[i % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip contentStyle={tooltipStyle} />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div className="glass-card">
          <div className="glass-card-title">Top Consumers</div>
          <ResponsiveContainer width="100%" height={350}>
            <BarChart data={data.top_consumers || items.slice(0, 8)} layout="vertical"
              margin={{ left: 140 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.04)" />
              <XAxis type="number" tick={{ fill: '#7A7A8C', fontSize: 11 }} />
              <YAxis type="category" dataKey="name" tick={{ fill: '#7A7A8C', fontSize: 10 }}
                width={130} />
              <Tooltip contentStyle={tooltipStyle} />
              <Bar dataKey="monthly_kwh" name="kWh" radius={[0, 8, 8, 0]}>
                {(data.top_consumers || items.slice(0, 8)).map((_, i) => (
                  <Cell key={i} fill={COLORS[i % COLORS.length]} opacity={0.85} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="glass-card">
        <div className="glass-card-title">
          {isDataDriven
            ? (isResidential ? 'Appliance Breakdown (from your data)' : 'Energy Breakdown (from your data)')
            : `Full ${isResidential ? 'Appliance' : 'Machine'} List`}
        </div>
        <div className="data-table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Category</th>
                {isDataDriven
                  ? <th>Data Source</th>
                  : <th>{isResidential ? 'Wattage' : 'kW'}</th>
                }
                <th>{isDataDriven ? 'Details' : (isResidential ? 'Daily Hours' : 'Monthly Hours')}</th>
                <th>Total kWh</th>
                <th>% Share</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item, i) => (
                <tr key={i}>
                  <td style={{ fontWeight: 600 }}>{item.name}</td>
                  <td>
                    <span className={`status-badge ${
                      item.category === 'Cooling' || item.category === 'Time-of-Day' ? 'info' :
                      item.category === 'Heating' ? 'warning' :
                      item.category === 'Kitchen' || item.category === 'Energy' ? 'success' :
                      item.category === 'Other' ? 'error' : 'info'
                    }`}>
                      {item.category}
                    </span>
                  </td>
                  {isDataDriven
                    ? <td style={{ fontSize: '0.78rem', color: '#7A7A8C' }}>
                        {item.source || ' - '}
                      </td>
                    : <td>{isResidential ? `${item.wattage}W` : `${item.kw} kW`}</td>
                  }
                  <td style={{ fontSize: '0.78rem', color: '#7A7A8C' }}>
                    {isDataDriven ? (item.detail || ' - ') :
                      (isResidential ? `${item.daily_hours}h` : `${item.usage_hours}h`)}
                  </td>
                  <td style={{ fontWeight: 600 }}>
                    {item.monthly_kwh.toLocaleString('en-IN')}
                  </td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <div style={{
                        width: `${Math.min(item.percentage, 100)}%`,
                        maxWidth: 80,
                        height: 6,
                        background: COLORS[i % COLORS.length],
                        borderRadius: 3,
                        minWidth: 4,
                      }} />
                      {item.percentage}%
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
