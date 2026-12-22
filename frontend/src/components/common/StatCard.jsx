import './StatCard.css';

const StatCard = ({ title, value, unit, icon: Icon, iconColor, change, changeLabel, subtitle }) => {
  const isPositive = change > 0;
  const isNegative = change < 0;

  return (
    <div className="stat-card">
      <div className="stat-card-header">
        <span className="stat-card-title">{title}</span>
        {Icon && (
          <span className="stat-card-icon" style={{ background: `${iconColor}22`, color: iconColor }}>
            <Icon size={18} />
          </span>
        )}
      </div>
      <div className="stat-card-value">
        {value}
        {unit && <span className="stat-card-unit">{unit}</span>}
      </div>
      {subtitle && <p className="stat-card-subtitle">{subtitle}</p>}
      {change !== undefined && (
        <div className={`stat-card-change ${isPositive ? 'positive' : isNegative ? 'negative' : ''}`}>
          <span>{isPositive ? '↑' : isNegative ? '↓' : '→'}</span>
          <span>{Math.abs(change)}%</span>
          {changeLabel && <span className="change-label">{changeLabel}</span>}
        </div>
      )}
    </div>
  );
};

export default StatCard;
