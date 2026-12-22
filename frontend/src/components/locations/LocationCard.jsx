import { MapPin, Cpu, Zap, Users } from 'lucide-react';
import Badge from '../common/Badge';
import { formatNumber } from '../../utils/formatters';
import './LocationCard.css';

const LocationCard = ({ location, onClick }) => (
  <div className="location-card" onClick={() => onClick && onClick(location)}>
    <div className="location-card-header">
      <div className="location-icon">
        <MapPin size={16} />
      </div>
      <Badge status={location.status} />
    </div>
    <h3 className="location-name">{location.name}</h3>
    <p className="location-zone">{location.zone} · {location.city}</p>
    <div className="location-stats">
      <div className="loc-stat">
        <Cpu size={13} />
        <span>{location.activeTiles}/{location.tileCount} tiles</span>
      </div>
      <div className="loc-stat">
        <Users size={13} />
        <span>{formatNumber(location.dailyFootfall)} /day</span>
      </div>
      <div className="loc-stat">
        <Zap size={13} />
        <span>{location.monthlyEnergy} kWh/mo</span>
      </div>
    </div>
  </div>
);

export default LocationCard;
