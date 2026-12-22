import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, Cpu, MapPin, BarChart2, FileText,
  Users, Settings, LogOut, Zap, ChevronLeft, Menu, CreditCard,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useSidebar } from '../../context/SidebarContext';
import { useToast } from '../common/Toast';
import './Sidebar.css';

const adminNav = [
  { label: 'Dashboard',     icon: LayoutDashboard, to: '/admin' },
  { label: 'Tiles',         icon: Cpu,              to: '/admin/tiles' },
  { label: 'Locations',     icon: MapPin,           to: '/admin/locations' },
  { label: 'Analytics',     icon: BarChart2,        to: '/admin/analytics' },
  { label: 'Reports',       icon: FileText,         to: '/admin/reports' },
  { label: 'Clients',       icon: Users,            to: '/admin/clients' },
  { label: 'Settings',      icon: Settings,         to: '/admin/settings' },
];

const businessNav = [
  { label: 'Dashboard',     icon: LayoutDashboard,  to: '/business' },
  { label: 'My Tiles',      icon: Cpu,              to: '/business/tiles' },
  { label: 'Locations',     icon: MapPin,           to: '/business/locations' },
  { label: 'Analytics',     icon: BarChart2,        to: '/business/analytics' },
  { label: 'Reports',       icon: FileText,         to: '/business/reports' },
  { label: 'Payments',      icon: CreditCard,       to: '/business/payments' },
];

const Sidebar = () => {
  const { user, logout } = useAuth();
  const { collapsed, toggle, mobileOpen, closeMobile } = useSidebar();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const navItems = user?.role === 'admin' ? adminNav : businessNav;

  const handleLogout = async () => {
    await logout();
    addToast({ message: 'Logged out successfully', type: 'success' });
    navigate('/');
  };

  const initials = user?.name
    ? user.name.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase()
    : '?';

  return (
    <>

      {mobileOpen && <div className="sidebar-overlay" onClick={closeMobile} />}

      <aside className={`sidebar ${collapsed ? 'sidebar-collapsed' : ''} ${mobileOpen ? 'sidebar-mobile-open' : ''}`}>

        <div className="sidebar-logo">
          <div className="logo-mark">
            <Zap size={18} />
          </div>
          {!collapsed && (
            <div className="logo-text">
              <span className="logo-name">KinetiStep</span>
              <span className="logo-tagline">Energy Monitor</span>
            </div>
          )}
          <button
            type="button"
            className="sidebar-toggle"
            onClick={toggle}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-expanded={!collapsed}
          >
            {collapsed ? <Menu size={16} /> : <ChevronLeft size={16} />}
          </button>
        </div>

        <div className="sidebar-user">
          <div className="user-avatar">{initials}</div>
          {!collapsed && (
            <div className="user-info">
              <span className="user-name">{user?.name}</span>
              <span className="user-role">{user?.role === 'admin' ? 'Administrator' : user?.company || 'Business Client'}</span>
            </div>
          )}
        </div>

        <nav className="sidebar-nav">
          {navItems.map(({ label, icon: Icon, to }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/admin' || to === '/business'}
              className={({ isActive }) => `nav-item ${isActive ? 'nav-active' : ''}`}
              onClick={closeMobile}
              title={collapsed ? label : undefined}
            >
              <Icon size={18} className="nav-icon" />
              {!collapsed && <span className="nav-label">{label}</span>}
              {collapsed && <span className="nav-tooltip">{label}</span>}
            </NavLink>
          ))}
        </nav>

        <button className="sidebar-logout" onClick={handleLogout} title={collapsed ? 'Logout' : undefined}>
          <LogOut size={18} />
          {!collapsed && <span>Log Out</span>}
        </button>
      </aside>
    </>
  );
};

export default Sidebar;
