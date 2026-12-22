const variantMap = {
  online: 'badge-success',
  active: 'badge-success',
  offline: 'badge-danger',
  inactive: 'badge-danger',
  maintenance: 'badge-warning',
  pending: 'badge-warning',
  completed: 'badge-success',
  locked: 'badge-info',
  unlocked: 'badge-success',
  admin: 'badge-primary',
  business: 'badge-info',
};

const Badge = ({ status, label, variant }) => {
  const cls = variant || variantMap[status] || 'badge-info';
  const text = label || (status ? status.charAt(0).toUpperCase() + status.slice(1) : '');

  return (
    <span className={`badge ${cls}`}>
      {status && <span className="badge-dot" />}
      {text}
    </span>
  );
};

export default Badge;
