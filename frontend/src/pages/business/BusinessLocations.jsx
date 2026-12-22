import { useState, useEffect } from 'react';
import { Info, MapPin } from 'lucide-react';
import Header from '../../components/layout/Header';
import LocationCard from '../../components/locations/LocationCard';
import SearchBar from '../../components/common/SearchBar';
import Modal from '../../components/common/Modal';
import Badge from '../../components/common/Badge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { useAuth } from '../../context/AuthContext';
import { getLocationsByClient } from '../../services/locationService';
import { formatNumber, formatDate } from '../../utils/formatters';
import './BusinessLocations.css';

const LocationModal = ({ location, onClose }) => {
  if (!location) return null;
  return (
    <Modal isOpen={!!location} onClose={onClose} title={location.name} size="md">
      <div className="biz-loc-detail">
        {[
          ['Zone',           location.zone],
          ['City',           location.city],
          ['Address',        location.address],
          ['Status',         null],
          ['Installed',      formatDate(location.installDate)],
          ['Total Tiles',    location.tileCount],
          ['Active Tiles',   location.activeTiles],
          ['Daily Footfall', formatNumber(location.dailyFootfall)],
          ['Monthly Energy', `${location.monthlyEnergy} kWh`],
        ].map(([k, v]) => (
          <div key={k} className="bld-row">
            <span>{k}</span>
            {k === 'Status' ? <Badge status={location.status} /> : <strong>{v}</strong>}
          </div>
        ))}
      </div>
    </Modal>
  );
};

const BusinessLocations = () => {
  const { user } = useAuth();
  const [locations, setLocations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    if (user) getLocationsByClient(user.id).then((d) => { setLocations(d); setLoading(false); });
  }, [user]);

  const filtered = locations.filter((l) => {
    const q = search.toLowerCase();
    return !q || l.name.toLowerCase().includes(q) || l.city.toLowerCase().includes(q);
  });

  if (loading) return <LoadingSpinner fullPage text="Loading locations…" />;

  return (
    <div className="business-locations">
      <Header
        title="My Locations"
        subtitle="Installation sites · demo data (reserved for future backend support)"
      />
      <div className="page-content page-enter">
        <div className="scope-note">
          <Info size={14} />
          <p>
            The current prototype is a <strong>single tile</strong> and the backend does not yet
            implement business accounts or site assignment — the sites listed here are
            <strong> demo data</strong>, not locations privately assigned to your account.
          </p>
        </div>

        <div className="filter-bar">
          <SearchBar value={search} onChange={setSearch} placeholder="Search locations…" />
        </div>
        <div className="locations-grid">
          {filtered.map((loc) => (
            <LocationCard key={loc.id} location={loc} onClick={setSelected} />
          ))}
          {filtered.length === 0 && (
            <div className="empty-state">
              <MapPin size={40} />
              <p>No locations found</p>
            </div>
          )}
        </div>
      </div>
      <LocationModal location={selected} onClose={() => setSelected(null)} />
    </div>
  );
};

export default BusinessLocations;
