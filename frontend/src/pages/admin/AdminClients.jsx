import { useState } from 'react';
import { Info, Users, Building2, MapPin, Cpu, TrendingUp } from 'lucide-react';
import Header from '../../components/layout/Header';
import Badge from '../../components/common/Badge';
import SearchBar from '../../components/common/SearchBar';
import Modal from '../../components/common/Modal';
import EmptyState from '../../components/common/EmptyState';
import Button from '../../components/common/Button';
import { mockUsers } from '../../data/mockUsers';
import { formatDate, formatNumber, formatEnergy } from '../../utils/formatters';
import './AdminClients.css';

const ClientDetailModal = ({ client, onClose }) => {
  if (!client) return null;
  const analytics = {};
  return (
    <Modal isOpen={!!client} onClose={onClose} title={client.name} size="md">
      <div className="client-detail">
        <div className="client-detail-avatar">{client.name.split(' ').map((n) => n[0]).join('').toUpperCase()}</div>
        <div className="client-detail-info">
          <div className="cdi-row"><span>Company</span><strong>{client.company}</strong></div>
          <div className="cdi-row"><span>Phone</span><span>{client.phone}</span></div>
          <div className="cdi-row"><span>Email</span><span>{client.email}</span></div>
          <div className="cdi-row"><span>Joined</span><span>{formatDate(client.joinDate)}</span></div>
          <div className="cdi-row"><span>Last Login</span><span>{formatDate(client.lastLogin)}</span></div>
          <div className="cdi-row"><span>Locations</span><span>{client.assignedLocations?.length || 0}</span></div>
          <div className="cdi-row"><span>Unlocked Reports</span><span>{client.unlockedReports?.length || 0}</span></div>
        </div>
        {analytics.name && (
          <div className="client-analytics-mini">
            <h4>Analytics Summary</h4>
            <div className="analytics-mini-grid">
              <div className="am-item">
                <span>{formatEnergy(analytics.totalEnergy)}</span>
                <label>Total Energy</label>
              </div>
              <div className="am-item">
                <span>{formatNumber(analytics.totalFootfall)}</span>
                <label>Total Footfall</label>
              </div>
              <div className="am-item">
                <span>{analytics.tiles}</span>
                <label>Tiles</label>
              </div>
              <div className="am-item">
                <span style={{ color: 'var(--color-success)' }}>+{analytics.monthlyGrowth}%</span>
                <label>Monthly Growth</label>
              </div>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
};

const AdminClients = () => {
  const clients = mockUsers.filter((u) => u.role === 'business');
  const [selected, setSelected] = useState(null);
  const [search, setSearch] = useState('');

  const filtered = clients.filter((c) => {
    const q = search.toLowerCase();
    return !q || c.name.toLowerCase().includes(q) || c.company?.toLowerCase().includes(q);
  });

  return (
    <div className="admin-clients">
      <Header
        title="Business Clients"
        subtitle="Client directory · demo data (reserved for future backend support)"
      />

      <div className="page-content page-enter">
        <div className="scope-note">
          <Info size={14} />
          <p>
            This directory displays <strong>demo client records</strong>. The backend implements Business
            Client accounts for authentication and report purchases, but does not yet expose an admin
            client-management directory.
          </p>
        </div>

        <div className="filter-bar" style={{ marginBottom: 20 }}>
          <SearchBar value={search} onChange={setSearch} placeholder="Search demo client records…" />
        </div>

        {clients.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No clients available"
            hint="No demo client records are currently configured."
          />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No matching clients"
            hint={`No demo clients match "${search.trim()}". Try a different name or company.`}
          >
            <Button variant="ghost" size="sm" onClick={() => setSearch('')}>
              Clear search
            </Button>
          </EmptyState>
        ) : (
          <div className="clients-grid">
            {filtered.map((client) => {
              const analytics = {};
              return (
                <div key={client.id} className="client-card" onClick={() => setSelected(client)}>
                  <div className="client-card-top">
                    <div className="client-avatar">
                      {client.name.split(' ').map((n) => n[0]).join('').toUpperCase()}
                    </div>
                    <Badge status="active" label="Active" />
                  </div>
                  <h3 className="client-name">{client.name}</h3>
                  <p className="client-company">
                    <Building2 size={12} /> {client.company}
                  </p>
                  <p className="client-phone">{client.phone}</p>
                  <div className="client-stats">
                    <div className="cs-item">
                      <MapPin size={12} />
                      <span>{client.assignedLocations?.length || 0} locations</span>
                    </div>
                    {analytics.tiles && (
                      <div className="cs-item">
                        <Cpu size={12} />
                        <span>{analytics.tiles} tiles</span>
                      </div>
                    )}
                    {analytics.totalEnergy && (
                      <div className="cs-item">
                        <TrendingUp size={12} />
                        <span>{analytics.totalEnergy} kWh</span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <ClientDetailModal client={selected} onClose={() => setSelected(null)} />
    </div>
  );
};

export default AdminClients;
