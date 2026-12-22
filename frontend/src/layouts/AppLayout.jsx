import { Outlet } from 'react-router-dom';
import Sidebar from '../components/layout/Sidebar';
import { useSidebar } from '../context/SidebarContext';
import './AppLayout.css';

const AppLayout = () => {
  const { collapsed } = useSidebar();

  return (
    <div className={`app-layout ${collapsed ? 'sidebar-is-collapsed' : ''}`}>
      <Sidebar />
      <div className="app-main">
        <Outlet />
      </div>
    </div>
  );
};

export default AppLayout;
