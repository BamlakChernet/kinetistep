import { Activity } from 'lucide-react';
import './HeadlineBanner.css';

const HeadlineBanner = ({ headline, lastSeenAt }) => (
  <div className="headline-banner">
    <span className="headline-icon"><Activity size={18} /></span>
    <div>
      <p className="headline-text">{headline || 'Waiting for data from the tile…'}</p>
      {lastSeenAt && (
        <p className="headline-sub">Last update {new Date(lastSeenAt).toLocaleTimeString()}</p>
      )}
    </div>
  </div>
);

export default HeadlineBanner;
