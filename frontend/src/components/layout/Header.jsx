import { Menu, RefreshCw } from 'lucide-react';
import ThemeToggle from '../common/ThemeToggle';
import { useSidebar } from '../../context/SidebarContext';
import { useAuth } from '../../context/AuthContext';
import './Header.css';

const Header = ({ title, subtitle, actions, onRefresh }) => {
  const { toggleMobile } = useSidebar();
  const { user } = useAuth();

  const greeting = () => {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 17) return 'Good afternoon';
    return 'Good evening';
  };

  return (
    <header className="app-header">
      <div className="header-left">
        <button className="mobile-menu-btn" onClick={toggleMobile} aria-label="Open navigation">
          <Menu size={20} />
        </button>
        <div className="header-titles">
          <h1 className="header-title">{title}</h1>
          {subtitle && <p className="header-subtitle">{subtitle}</p>}
        </div>
      </div>
      <div className="header-right">
        {actions && <div className="header-actions">{actions}</div>}
        <div className="header-meta">
          <span className="header-greeting">{greeting()}, {user?.name?.split(' ')[0]}</span>
        </div>
        {onRefresh && (
          <button className="header-btn" title="Refresh data" onClick={onRefresh} aria-label="Refresh data">
            <RefreshCw size={16} />
          </button>
        )}
        <ThemeToggle />
      </div>
    </header>
  );
};

export default Header;
