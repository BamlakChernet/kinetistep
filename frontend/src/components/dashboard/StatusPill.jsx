import './StatusPill.css';

const StatusPill = ({ status, ageS, label }) => (
  <span className={`status-pill status-${status || 'unknown'}`}>
    <span className="status-pill-dot" />
    {label || renderLabel(status, ageS)}
  </span>
);

const renderLabel = (status, ageS) => {
  const secs = Number(ageS || 0);
  if (status === 'online') return 'Live';
  if (status === 'stale') return `Stale · last seen ${Math.round(secs)} s ago`;
  if (status === 'offline') return `Offline · last seen ${Math.round(secs / 60)} min ago`;
  return 'Connecting…';
};

export default StatusPill;
