import { useState } from 'react';
import { Footprints, CalendarDays, BarChart3, Zap, Clock, Sun, Info } from 'lucide-react';
import Header from '../../components/layout/Header';
import StatCard from '../../components/common/StatCard';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorState from '../../components/common/ErrorState';
import EmptyState from '../../components/common/EmptyState';
import HeadlineBanner from '../../components/dashboard/HeadlineBanner';
import HourlyProfileChart from '../../components/analytics/HourlyProfileChart';
import DailyTrendChart from '../../components/analytics/DailyTrendChart';
import PeriodSplit from '../../components/analytics/PeriodSplit';
import SeriesBatteryChart from '../../components/dashboard/SeriesBatteryChart';
import useApi from '../../hooks/useApi';
import {
  getFootfallReport, getSeries, DEFAULT_DEVICE_ID,
} from '../../services/dashboardService';
import { ICON } from '../../utils/statColors';
import { formatInt, formatEnergyMwh } from '../../utils/formatters';
import './AdminAnalytics.css';

const RANGE_OPTIONS = [
  { value: 1,  label: 'Last 1 day' },
  { value: 7,  label: 'Last 7 days' },
  { value: 14, label: 'Last 14 days' },
  { value: 30, label: 'Last 30 days' },
  { value: 90, label: 'Last 90 days' },
];

const rangeLabel = (days) =>
  (RANGE_OPTIONS.find((o) => o.value === days) || {}).label || `Last ${days} days`;

const AdminAnalytics = () => {
  const [days, setDays] = useState(30);

  const report = useApi(() => getFootfallReport(DEFAULT_DEVICE_ID, days), [days]);

  const series = useApi(() => getSeries(DEFAULT_DEVICE_ID, '1d', days * 24), [days]);

  if (report.loading) return <LoadingSpinner fullPage text="Loading analytics…" />;

  if (report.empty) {
    return (
      <div className="admin-analytics">
        <Header title="Analytics" subtitle={`Tile ${DEFAULT_DEVICE_ID} · prototype analytics`} />
        <div className="page-content page-enter">
          <EmptyState
            title="Waiting for data from the tile"
            hint="The backend has no readings for this tile yet. Analytics will appear as soon as the tile uploads."
          />
        </div>
      </div>
    );
  }

  if (report.error) {
    return (
      <div className="admin-analytics">
        <Header title="Analytics" subtitle={`Tile ${DEFAULT_DEVICE_ID} · prototype analytics`} />
        <div className="page-content page-enter">
          <ErrorState error={report.error} onRetry={report.refetch} />
        </div>
      </div>
    );
  }

  const R = report.data;
  const points = series.data?.points || [];
  const profileTotal = (R.hourly_profile || []).reduce((s, p) => s + (p.steps || 0), 0);

  return (
    <div className="admin-analytics">
      <Header
        title="Analytics"
        subtitle={`Tile ${DEFAULT_DEVICE_ID} · prototype analytics`}
        onRefresh={() => { report.refetch(); series.refetch(); }}
        actions={
          <select className="biz-range-select" value={days} onChange={(e) => setDays(Number(e.target.value))}>
            {RANGE_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
        }
      />

      <div className="page-content page-enter">

        <div className="scope-note">
          <Info size={14} />
          <p>
            These analytics represent the available <strong>KinetiStep tile prototype</strong>
            {' '}({DEFAULT_DEVICE_ID}) — not a multi-tile or citywide deployment. All values come
            from the tile's recorded readings.
          </p>
        </div>

        <HeadlineBanner headline={R.summary} />

        <div className="biz-stats-grid">
          <StatCard title="Total footfalls" value={formatInt(R.total_steps)} subtitle={`${rangeLabel(days)} · ${R.days_with_data} day(s) with data`} icon={Footprints} iconColor={ICON.primary()} />
          <StatCard title="Average daily footfalls" value={formatInt(R.daily_average_steps)} subtitle="Steps per day with recorded data" icon={CalendarDays} iconColor={ICON.info()} />
          <StatCard title="Days with recorded data" value={formatInt(R.days_with_data)} subtitle={`of ${R.days} requested`} icon={BarChart3} iconColor={ICON.accent()} />
          <StatCard title="Total harvested energy" value={formatEnergyMwh(R.total_energy_mwh)} subtitle="Across the selected period" icon={Zap} iconColor={ICON.success()} />
        </div>

        <div className="dash-row-two">
          <div className="dash-card">
            <h3 className="dash-card-title">Peak activity hour</h3>
            <div className="peak-block">
              <Clock size={30} className="peak-icon" />
              <div>
                <p className="peak-value">{R.peak_hour?.label ?? '–'}</p>
                <p className="peak-sub">{formatInt(R.peak_hour?.steps)} steps recorded</p>
              </div>
            </div>
          </div>
          <div className="dash-card">
            <h3 className="dash-card-title">Busiest day</h3>
            <div className="peak-block">
              <Sun size={30} className="peak-icon" />
              <div>
                <p className="peak-value">{R.busiest_day?.date ?? '–'}</p>
                <p className="peak-sub">{formatInt(R.busiest_day?.steps)} steps recorded</p>
              </div>
            </div>
          </div>
        </div>

        <div className="dash-card">
          <div className="dash-card-header">
            <h3 className="dash-card-title">Hourly footfall distribution</h3>
            <span className="chart-unit-tag">24-hour profile · steps per local hour</span>
          </div>
          <HourlyProfileChart profile={R.hourly_profile} />
          <p className="dash-chart-note">
            Steps aggregated per local hour ({R.timezone}). Hours with zero bars had no counted steps.
          </p>
        </div>

        <div className="dash-card">
          <div className="dash-card-header">
            <h3 className="dash-card-title">Daily footfall trend</h3>
            <span className="chart-unit-tag">{R.days}-day period</span>
          </div>
          {R.daily?.length ? (
            <DailyTrendChart daily={R.daily} />
          ) : (
            <EmptyState title="No daily totals yet" hint="Bars appear once readings span more than one day." />
          )}
        </div>

        <div className="dash-card">
          <div className="dash-card-header">
            <h3 className="dash-card-title">Day-part distribution</h3>
            <span className="chart-unit-tag">Share of recorded steps</span>
          </div>
          <PeriodSplit periods={R.periods} />
        </div>

        <div className="dash-card">
          <div className="dash-card-header">
            <h3 className="dash-card-title">Hourly breakdown</h3>
            <span className="chart-unit-tag">24 rows · share of profile</span>
          </div>
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Hour</th>
                  <th>Steps</th>
                  <th>Share of hourly profile</th>
                </tr>
              </thead>
              <tbody>
                {(R.hourly_profile || []).map((p) => {
                  const share = profileTotal
                    ? Number(((p.steps / profileTotal) * 100).toFixed(1))
                    : 0;
                  return (
                    <tr key={p.hour} className={p.hour === R.peak_hour?.hour ? 'hour-row-peak' : ''}>
                      <td>{p.label}</td>
                      <td className="hour-steps">{formatInt(p.steps)}</td>
                      <td>{share}%</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className="dash-card">
          <div className="dash-card-header">
            <h3 className="dash-card-title">Battery voltage and charge current</h3>
            <span className="chart-unit-tag">Daily buckets · {R.timezone}</span>
          </div>
          {series.loading ? (
            <LoadingSpinner text="Loading series…" />
          ) : series.error ? (
            <ErrorState error={series.error} onRetry={series.refetch} compact />
          ) : points.length ? (
            <>
              <SeriesBatteryChart points={points} />
              <p className="dash-chart-note">
                Line breaks mark periods with no readings (offline), never zero values.
                {points.some((p) => p.reboot) ? ' A red-flagged bucket indicates a tile reboot.' : ''}
              </p>
            </>
          ) : (
            <EmptyState title="No series data available" hint="Daily buckets appear once readings exist for the selected period." />
          )}
        </div>

        <p className="biz-foot-note">
          All metrics are calculated by the backend from tile {DEFAULT_DEVICE_ID} readings for the
          selected period. Multi-tile fleet analytics will arrive when the deployment grows.
        </p>
      </div>
    </div>
  );
};

export default AdminAnalytics;

