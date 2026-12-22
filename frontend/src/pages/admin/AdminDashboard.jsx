import { useState } from 'react';
import { Footprints, Zap, Gauge, Waves, ArrowUpRight, Radio, Clock, RotateCcw } from 'lucide-react';
import Header from '../../components/layout/Header';
import StatCard from '../../components/common/StatCard';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorState from '../../components/common/ErrorState';
import EmptyState from '../../components/common/EmptyState';
import StatusPill from '../../components/dashboard/StatusPill';
import HeadlineBanner from '../../components/dashboard/HeadlineBanner';
import BatteryMeter from '../../components/dashboard/BatteryMeter';
import LightControl from '../../components/dashboard/LightControl';
import SeriesFootfallChart from '../../components/dashboard/SeriesFootfallChart';
import SeriesBatteryChart from '../../components/dashboard/SeriesBatteryChart';
import useApi from '../../hooks/useApi';
import usePolling from '../../hooks/usePolling';
import {
  getLiveReading, getSeries, getReadingLog,
  getTileSummary, getLightControl, setLightControl,
} from '../../services/dashboardService';
import { DEFAULT_DEVICE_ID } from '../../services/dashboardService';
import {
  formatInt, formatEnergyMwh, formatEnergyMj, formatVoltage,
  formatCurrentMa, formatPowerMw, formatRssi, formatIsoUtcTime,
} from '../../utils/formatters';
import { ICON } from '../../utils/statColors';
import './AdminDashboard.css';

const BUCKET_OPTIONS = [
  { value: '5m', label: '5-minute (last 3 h)' },
  { value: '1h', label: 'Hourly (last 24 h)' },
  { value: '1d', label: 'Daily (last 14 days)' },
];

const LIVE_INTERVAL_MS    =  5_000;
const SERIES_INTERVAL_MS  = 15_000;
const LOG_INTERVAL_MS     = 10_000;

const AdminDashboard = () => {
  const [bucket, setBucket] = useState('5m');

  const live   = usePolling(getLiveReading, [],         LIVE_INTERVAL_MS);
  const series = usePolling(() => getSeries(DEFAULT_DEVICE_ID, bucket), [bucket], SERIES_INTERVAL_MS);
  const log    = usePolling(() => getReadingLog(DEFAULT_DEVICE_ID, 12), [],       LOG_INTERVAL_MS);

  const summary = useApi(getTileSummary, []);
  const control = useApi(getLightControl, []);

  const [savingMode, setSavingMode] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [confirmedMode, setConfirmedMode] = useState(null);

  const handleSaveMode = async (mode) => {
    if (savingMode) return false;
    setSavingMode(true);
    setSaveError('');
    try {
      const res = await setLightControl(DEFAULT_DEVICE_ID, mode);
      setConfirmedMode(res?.light_mode ?? mode);
      return true;
    } catch (err) {
      setSaveError(err?.message || 'Could not save the light mode. Previous mode restored.');
      return false;
    } finally {
      setSavingMode(false);
    }
  };

  if (live.loading) return <LoadingSpinner fullPage text="Loading dashboard…" />;
  if (live.empty) {
    return (
      <div className="admin-dashboard">
        <Header title="Admin Dashboard" subtitle={`Tile ${DEFAULT_DEVICE_ID}`} />
        <div className="page-content page-enter">
          <EmptyState
            title="Waiting for data from the tile"
            hint="The backend has no readings for this tile yet. Charts and totals will appear as soon as the tile uploads."
          />
        </div>
      </div>
    );
  }
  if (live.error) {
    return (
      <div className="admin-dashboard">
        <Header title="Admin Dashboard" subtitle={`Tile ${DEFAULT_DEVICE_ID}`} />
        <div className="page-content page-enter">
          <ErrorState error={live.error} onRetry={live.refetch} />
        </div>
      </div>
    );
  }

  const L = live.data;

  return (
    <div className="admin-dashboard">
      <Header
        title="Admin Dashboard"
        subtitle={`Tile ${DEFAULT_DEVICE_ID} · KinetiStep Smart Tile`}
        actions={<StatusPill status={L.status} ageS={L.age_s} />}
        onRefresh={() => { setConfirmedMode(null); live.refetch(); series.refetch(); log.refetch(); summary.refetch(); control.refetch(); }}
      />

      <div className="page-content page-enter">

        <HeadlineBanner headline={L.headline} lastSeenAt={L.last_seen_at} />

        <div className="dash-stats-grid">
          <StatCard title="Footsteps (all time)" value={formatInt(L.steps_all_time)} icon={Footprints} iconColor={ICON.accent()} subtitle={summary.data ? `Today: ${formatInt(summary.data.steps_today)} steps` : undefined} />
          <StatCard
            title="Energy harvested"
            value={formatEnergyMwh(L.energy_mwh_total)}
            subtitle={`${formatEnergyMj(L.energy_mj_total)} total · avg ${formatEnergyMj(L.avg_mj_per_step)}/step`}
            icon={Zap}
            iconColor={ICON.primary()}
          />
          <StatCard
            title="Battery"
            value={formatVoltage(L.battery_v)}
            subtitle={L.battery_note}
            icon={Gauge}
            iconColor={L.battery_state === 'ok' ? ICON.success() : ICON.warning()}
          />
          <StatCard
            title="Current · power"
            value={formatCurrentMa(L.charge_ma)}
            subtitle={`${formatPowerMw(L.power_mw)} into the battery · peak ${formatCurrentMa(L.peak_ma)}`}
            icon={Waves}
            iconColor={ICON.info()}
          />
          <StatCard
            title="Energy from last step"
            value={formatEnergyMj(L.last_step_mj)}
            subtitle="Stored between the last two steps"
            icon={Zap}
            iconColor={ICON.accent()}
          />
          <StatCard
            title="Generator capacitor"
            value={formatVoltage(L.vcap_v)}
            subtitle="Voltage across the generator capacitor (C1)"
            icon={ArrowUpRight}
            iconColor={ICON.info()}
          />
          <StatCard
            title="Link · uptime"
            value={formatRssi(L.rssi_dbm)}
            subtitle={`Up ${L.uptime_text}${L.reboots ? ` · ${L.reboots} reboot(s) seen` : ''}`}
            icon={Radio}
            iconColor={ICON.success()}
          />
        </div>

        <div className="dash-row-two">
          <div className="dash-card">
            <h3 className="dash-card-title">Battery</h3>
            <BatteryMeter
              batteryV={L.battery_v}
              batteryPct={L.battery_pct}
              batteryState={L.battery_state}
              batteryNote={L.battery_note}
            />
          </div>

          <div className="dash-card">
            <h3 className="dash-card-title">Street light mode</h3>
            <LightControl
              lightMode={confirmedMode ?? control.data?.light_mode ?? L.light_mode}
              lightOn={L.light_on}
              onSaveMode={handleSaveMode}
              saving={savingMode}
              saveError={saveError}
            />
          </div>
        </div>

        <div className="dash-card">
          <div className="dash-card-header">
            <h3 className="dash-card-title">Footsteps per interval</h3>
            <select className="dash-bucket-select" value={bucket} onChange={(e) => setBucket(e.target.value)}>
              {BUCKET_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </div>
          {series.loading ? (
            <LoadingSpinner text="Loading series…" />
          ) : series.error ? (
            <ErrorState error={series.error} onRetry={series.refetch} compact />
          ) : (
            <>
              <SeriesFootfallChart points={series.data?.points || []} />
              <p className="dash-chart-note">
                {series.data?.note} Grey/dashed = no data (offline), not zero. Red bar = tile rebooted.
              </p>
            </>
          )}
        </div>

        <div className="dash-card">
          <div className="dash-card-header">
            <h3 className="dash-card-title">Battery voltage and charge current</h3>
          </div>
          {series.loading ? (
            <LoadingSpinner text="Loading series…" />
          ) : series.error ? (
            <ErrorState error={series.error} compact />
          ) : (
            <SeriesBatteryChart points={series.data?.points || []} />
          )}
        </div>

        <div className="dash-card">
          <div className="dash-card-header">
            <h3 className="dash-card-title">Recent uploads</h3>
          </div>
          {log.loading ? (
            <LoadingSpinner text="Loading uploads…" />
          ) : log.error ? (
            <ErrorState error={log.error} onRetry={log.refetch} compact />
          ) : !log.data || log.data.readings.length === 0 ? (
            <EmptyState title="No uploads yet" hint="Rows appear when the tile sends readings." />
          ) : (
            <div className="table-wrapper">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Time (local)</th>
                    <th>Steps</th>
                    <th>Battery V</th>
                    <th>mA</th>
                    <th>mWh</th>
                    <th>Light</th>
                  </tr>
                </thead>
                <tbody>
                  {log.data.readings.map((r) => (
                    <tr key={r.received_at}>
                      <td>
                        {r.time_local}
                        {r.reboot_detected ? <span title="Tile rebooted" className="log-flag log-flag-reboot"> ⟲</span> : null}
                        {r.seq_gap ? <span title="Sequence gap (missed sends)" className="log-flag log-flag-gap"> ⚠</span> : null}
                      </td>
                      <td>{formatInt(r.steps)}</td>
                      <td>{formatVoltage(r.battery_v)}</td>
                      <td>{formatCurrentMa(r.charge_ma, 1)}</td>
                      <td>{r.energy_mwh}</td>
                      <td>{r.light_on ? 'On' : 'Off'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <p className="dash-foot-note">
          <Clock size={12} /> Last update {formatIsoUtcTime(L.last_seen_at)} · <RotateCcw size={12} /> Use refresh to reload data · payments remain simulated.
        </p>
      </div>
    </div>
  );
};

export default AdminDashboard;

