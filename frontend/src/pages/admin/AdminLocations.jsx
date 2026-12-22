import { useState, useEffect } from 'react';
import { Info, Plus, MapPin } from 'lucide-react';
import Header from '../../components/layout/Header';
import LocationCard from '../../components/locations/LocationCard';
import SearchBar from '../../components/common/SearchBar';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import Badge from '../../components/common/Badge';
import Input from '../../components/common/Input';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { useToast } from '../../components/common/Toast';
import { getAllLocations, createLocation } from '../../services/locationService';
import { formatNumber, formatDate } from '../../utils/formatters';
import './AdminLocations.css';

const LocationDetailModal = ({ location, onClose }) => {
  if (!location) return null;
  return (
    <Modal isOpen={!!location} onClose={onClose} title={location.name} size="md">
      <div className="loc-detail">
        <div className="loc-detail-row">
          <span>Zone</span><span>{location.zone}</span>
        </div>
        <div className="loc-detail-row">
          <span>City</span><span>{location.city}</span>
        </div>
        <div className="loc-detail-row">
          <span>Address</span><span>{location.address}</span>
        </div>
        <div className="loc-detail-row">
          <span>Status</span><Badge status={location.status} />
        </div>
        <div className="loc-detail-row">
          <span>Installed</span><span>{formatDate(location.installDate)}</span>
        </div>
        <div className="loc-detail-row">
          <span>Total Tiles</span><span>{location.tileCount}</span>
        </div>
        <div className="loc-detail-row">
          <span>Active Tiles</span><span style={{ color: 'var(--color-success)' }}>{location.activeTiles}</span>
        </div>
        <div className="loc-detail-row">
          <span>Daily Footfall</span><span>{formatNumber(location.dailyFootfall)}</span>
        </div>
        <div className="loc-detail-row">
          <span>Monthly Energy</span><span style={{ color: 'var(--color-primary)' }}>{location.monthlyEnergy} kWh</span>
        </div>
        <div className="loc-detail-row">
          <span>Coordinates</span>
          <span style={{ fontFamily: 'monospace', fontSize: 12 }}>
            {location.coordinates.lat}, {location.coordinates.lng}
          </span>
        </div>
      </div>
    </Modal>
  );
};

const AddLocationModal = ({ isOpen, onClose, onAdd }) => {
  const [form, setForm] = useState({ name: '', city: '', zone: '', address: '' });
  const { addToast } = useToast();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name || !form.city) {
      addToast({ message: 'Name and city are required', type: 'error' });
      return;
    }
    await onAdd(form);
    setForm({ name: '', city: '', zone: '', address: '' });
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Add New Location" size="sm"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button variant="primary" onClick={handleSubmit}>Add Location</Button>
        </>
      }
    >
      <form className="add-loc-form" onSubmit={handleSubmit}>
        <Input label="Location Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Bole Airport" />
        <Input label="City" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} placeholder="e.g. Addis Ababa" />
        <Input label="Zone / Area" value={form.zone} onChange={(e) => setForm({ ...form, zone: e.target.value })} placeholder="e.g. Departure Hall" />
        <Input label="Address" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} placeholder="Full address" />
      </form>
    </Modal>
  );
};

const AdminLocations = () => {
  const [locations, setLocations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(null);
  const [showAdd, setShowAdd] = useState(false);
  const { addToast } = useToast();

  useEffect(() => {
    getAllLocations().then((data) => { setLocations(data); setLoading(false); });
  }, []);

  const filtered = locations.filter((l) => {
    const q = search.toLowerCase();
    return !q || l.name.toLowerCase().includes(q) || l.city.toLowerCase().includes(q) || l.zone.toLowerCase().includes(q);
  });

  const handleAdd = async (data) => {
    const newLoc = await createLocation(data);
    setLocations((prev) => [...prev, { ...newLoc, tileCount: 0, activeTiles: 0, status: 'active', dailyFootfall: 0, monthlyEnergy: 0 }]);
    addToast({ message: 'Location added successfully', type: 'success' });
  };

  if (loading) return <LoadingSpinner fullPage text="Loading locations…" />;

  return (
    <div className="admin-locations">
      <Header
        title="Location Management"
        subtitle="Installation sites · demo data (reserved for future backend support)"
      />

      <div className="page-content page-enter">
        <div className="scope-note">
          <Info size={14} />
          <p>
            The current prototype deploys a <strong>single tile</strong>, and the backend exposes no
            location endpoints yet — these site records are <strong>demo data</strong> reserved for
            a future deployment-management phase. Location CRUD shown here does not persist to the
            backend.
          </p>
        </div>

        <div className="filter-bar">
          <SearchBar value={search} onChange={setSearch} placeholder="Search locations…" />
          <Button variant="primary" size="sm" icon={Plus} onClick={() => setShowAdd(true)}>
            Add Location
          </Button>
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

      <LocationDetailModal location={selected} onClose={() => setSelected(null)} />
      <AddLocationModal isOpen={showAdd} onClose={() => setShowAdd(false)} onAdd={handleAdd} />
    </div>
  );
};

export default AdminLocations;
