import './EmptyState.css';

const EmptyState = ({ icon: Icon, title = 'No data yet', hint, children }) => (
  <div className="empty-state-panel">
    {Icon && <Icon size={34} className="empty-state-icon" />}
    <p className="empty-state-title">{title}</p>
    {hint && <p className="empty-state-hint">{hint}</p>}
    {children}
  </div>
);

export default EmptyState;
