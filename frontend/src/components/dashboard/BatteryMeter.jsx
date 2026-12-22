import { formatBatteryPct, formatVoltage } from '../../utils/formatters';
import './BatteryMeter.css';

const stateColor = (state) =>
  state === 'cutoff' ? 'var(--color-danger)'
  : state === 'low' ? 'var(--color-warning)'
  : 'var(--color-success)';

const BatteryMeter = ({ batteryV, batteryPct, batteryState, batteryNote }) => (
  <div className="battery-meter">
    <div className="battery-value">
      {formatVoltage(batteryV)}
      <span className="battery-pct">{formatBatteryPct(batteryPct)}</span>
    </div>
    <div className="battery-bar-bg">
      <div
        className="battery-bar-fill"
        style={{ width: `${Math.max(0, Math.min(100, Number(batteryPct) || 0))}%`, background: stateColor(batteryState) }}
      />
    </div>
    {batteryNote && (
      <p className="battery-note" style={{ color: stateColor(batteryState) }}>{batteryNote}</p>
    )}
  </div>
);

export default BatteryMeter;
