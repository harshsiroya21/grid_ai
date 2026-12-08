import { NavLink } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import LiquidGlassButton from './LiquidGlassButton';
import {
  Zap, LayoutDashboard, Upload, TrendingUp,
  GitCompareArrows, Lightbulb, PieChart, FileCheck,
  Home, Factory
} from 'lucide-react';

export default function Sidebar() {
  const { mode, setMode } = useApp();

  const navItems = [
    { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
    { to: '/input', icon: Upload, label: 'Data Input' },
    { to: '/prediction', icon: TrendingUp, label: 'Prediction' },
    { to: '/comparison', icon: GitCompareArrows, label: 'Model Comparison' },
    { to: '/suggestions', icon: Lightbulb, label: 'Suggestions' },
    { to: '/breakdown', icon: PieChart, label: 'Breakdown' },
    { to: '/validation', icon: FileCheck, label: 'Validation' },
  ];

  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <Zap size={22} />
        ElectroBill
      </div>

      <div className="mode-selector">
        <LiquidGlassButton
          variant={mode === 'residential' ? 'primary' : 'ghost'}
          size="xs"
          rounded={24}
          onClick={() => setMode('residential')}
        >
          <Home size={12} />
          Home
        </LiquidGlassButton>
        <LiquidGlassButton
          variant={mode === 'industrial' ? 'amber' : 'ghost'}
          size="xs"
          rounded={24}
          onClick={() => setMode('industrial')}
        >
          <Factory size={12} />
          Industry
        </LiquidGlassButton>
      </div>

      <nav className="nav-section">
        <div className="nav-section-title">Navigation</div>
        {navItems.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `nav-item ${isActive ? `active ${mode === 'industrial' ? 'industrial' : ''}` : ''}`
            }
          >
            <Icon size={18} />
            {label}
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}
