import { formatInt, formatPercent } from '../../utils/formatters';
import { CHART } from '../../utils/chartTheme';
import './PeriodSplit.css';

const PARTS = [
  { key: 'morning',   label: 'Morning',   hours: '05:00–12:00', tone: () => CHART.secondary() },
  { key: 'afternoon', label: 'Afternoon', hours: '12:00–16:00', tone: () => CHART.accent() },
  { key: 'evening',   label: 'Evening',    hours: '16:00–22:00', tone: () => CHART.primary() },
  { key: 'night',     label: 'Night',      hours: '22:00–05:00', tone: () => CHART.neutral() },
];

const PeriodSplit = ({ periods = {} }) => (
  <div className="period-split">
    {PARTS.map(({ key, label, hours, tone }) => {
      const p = periods[key] || { steps: 0, share_pct: 0 };
      return (
        <div key={key} className="period-part">
          <div className="period-part-head">
            <span className="period-dot" style={{ background: tone() }} />
            <span className="period-label">{label}</span>
            <span className="period-hours">{hours}</span>
          </div>
          <p className="period-steps">{formatInt(p.steps)} steps</p>
          <div className="period-bar-bg">
            <div className="period-bar-fill" style={{ width: `${Math.min(100, Number(p.share_pct) || 0)}%`, background: tone() }} />
          </div>
          <p className="period-share">{formatPercent(p.share_pct)} of daily activity</p>
        </div>
      );
    })}
  </div>
);

export default PeriodSplit;
