import { NavLink } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import UserMenu from './UserMenu';
import LiquidGlassButton from './LiquidGlassButton';
import {
  Zap, LayoutDashboard, Upload, TrendingUp,
  GitCompareArrows, Lightbulb, PieChart, FileCheck,
  Home, Factory
} from 'lucide-react';

export default function TopNav() {
  const { mode, setMode, setSavedBillsOpen, setPredictionHistoryOpen, setSetupModalOpen } = useApp();

  const navItems = [
    { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
    { to: '/input', icon: Upload, label: 'Data Input' },
    { to: '/prediction', icon: TrendingUp, label: 'Prediction' },
    { to: '/comparison', icon: GitCompareArrows, label: 'Compare' },
    { to: '/suggestions', icon: Lightbulb, label: 'Tips' },
    { to: '/breakdown', icon: PieChart, label: 'Breakdown' },
    { to: '/validation', icon: FileCheck, label: 'Validation' },
  ];

  return (
    <nav className="topnav">
      <div className="topnav-logo">
        <Zap size={20} />
        ElectroBill
      </div>

      <div className="topnav-links">
        {navItems.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `topnav-link ${isActive ? `active ${mode === 'industrial' ? 'industrial' : ''}` : ''}`
            }
          >
            <Icon size={15} />
            <span>{label}</span>
          </NavLink>
        ))}
      </div>

      <div className="topnav-divider" />

      <div className="mode-switcher">
        <LiquidGlassButton
          variant={mode === 'residential' ? 'primary' : 'ghost'}
          size="xs"
          rounded={28}
          padding="5px 12px"
          onClick={() => setMode('residential')}
        >
          <Home size={12} />
          Home
        </LiquidGlassButton>
        <LiquidGlassButton
          variant={mode === 'industrial' ? 'amber' : 'ghost'}
          size="xs"
          rounded={28}
          padding="5px 12px"
          onClick={() => setMode('industrial')}
        >
          <Factory size={12} />
          Industry
        </LiquidGlassButton>
      </div>

      <div className="topnav-divider" />

      <UserMenu
        onOpenSavedBills={() => setSavedBillsOpen(true)}
        onOpenPredictionHistory={() => setPredictionHistoryOpen(true)}
        onOpenSetupModal={() => setSetupModalOpen(true)}
      />
    </nav>
  );
}
