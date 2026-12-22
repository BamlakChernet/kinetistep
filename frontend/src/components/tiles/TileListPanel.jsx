import { Cpu, Wifi, WifiOff, AlarmClock, Footprints, Zap, Gauge, Lightbulb, Radio, RefreshCcw, Activity } from 'lucide-react';
import Badge from '../common/Badge';
import StatusPill from '../dashboard/StatusPill';
import { formatInt, formatEnergyMwh, formatVoltage, formatBatteryPct, formatIsoUtc } from '../../utils/formatters';
import './TileListPanel.css';

const TileDetailRow = ({ label, value }) => (
  <div className="tile-detail-row">
    <span className="tile-detail-label">{label}</span>
    <span className="tile-detail-value">{value}</span>
  </div>
);

const batteryColor = (state) =>
  state === 'cutoff' ? 'var(--color-danger)'
  : state === 'low' ? 'var(--color-warning)'
  : 'var(--color-success)';

const TileViewCard = ({ tile }) => (
  <div className={`tile-view-card status-border-${tile.status}`}>
    <div className="tile-view-head">
      <div className="tile-view-id">
        <span className="tile-view-icon"><Cpu size={18} /></span>
        <code className="tile-view-code">{tile.device_id}</code>
      </div>
      <StatusPill status={tile.status} ageS={tile.age_s} />
    </div>

    <div className="tile-view-battery">
      <div className="tile-view-battery-top">
        <span className="tile-view-battery-label"><Gauge size={14} /> Battery</span>
        <span className="tile-view-battery-val">
          {formatVoltage(tile.battery_v)} · {formatBatteryPct(tile.battery_pct)}
        </span>
      </div>
      <div className="tile-view-battery-bar">
        <div
          className="tile-view-battery-fill"
          style={{
            width: `${Math.max(0, Math.min(100, Number(tile.battery_pct) || 0))}%`,
            background: batteryColor(tile.battery_state),
          }}
        />
      </div>
      <p className="tile-view-battery-note">
        State: {tile.battery_state ?? '–'} · {tile.charging ? 'charging' : 'not charging'}
      </p>
    </div>

    <div className="tile-view-stats">
      <div className="tile-view-stat">
        <Footprints size={15} />
        <div>
          <span className="tile-view-stat-value">{formatInt(tile.total_steps)}</span>
          <span className="tile-view-stat-label">Total footfalls</span>
        </div>
      </div>
      <div className="tile-view-stat">
        <Zap size={15} />
        <div>
          <span className="tile-view-stat-value">{formatEnergyMwh(tile.energy_mwh_total)}</span>
          <span className="tile-view-stat-label">Energy harvested</span>
        </div>
      </div>
    </div>

    <div className="tile-view-details">
      <TileDetailRow label="Last seen" value={tile.last_seen_at ? formatIsoUtc(tile.last_seen_at) : '–'} />
      <TileDetailRow label="Readings received" value={formatInt(tile.reading_count)} />
      <TileDetailRow label="Last sequence no." value={formatInt(tile.last_seq)} />
      <TileDetailRow label="Reboots seen" value={formatInt(tile.reboots)} />
      <TileDetailRow label="Sequence gaps" value={formatInt(tile.total_seq_gaps)} />
      <TileDetailRow label="Street light" value={tile.light_on ? 'On' : 'Off'} />
      <TileDetailRow label="Device screen" value={tile.screen_on ? 'On' : 'Off'} />
    </div>
  </div>
);

const TileListPanel = ({ tiles = [] }) => (
  <div className="tile-list-panel">
    <div className="tile-list-count">
      <Activity size={14} />
      <span>
        {tiles.length === 1
          ? 'One tile is reporting to this backend.'
          : `${tiles.length} tiles are reporting to this backend.`}
      </span>
    </div>
    <div className="tile-list-grid">
      {tiles.map((tile) => (
        <TileViewCard key={tile.device_id} tile={tile} />
      ))}
    </div>
  </div>
);

export default TileListPanel;
