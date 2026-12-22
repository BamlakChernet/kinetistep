import { useState } from 'react';
import { Footprints, CalendarDays, BarChart3, Clock, Sun, Zap } from 'lucide-react';
import Header from '../../components/layout/Header';
import StatCard from '../../components/common/StatCard';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorState from '../../components/common/ErrorState';
import EmptyState from '../../components/common/EmptyState';
import HeadlineBanner from '../../components/dashboard/HeadlineBanner';
import HourlyProfileChart from '../../components/analytics/HourlyProfileChart';
import DailyTrendChart from '../../components/analytics/DailyTrendChart';
import PeriodSplit from '../../components/analytics/PeriodSplit';
import useApi from '../../hooks/useApi';
import { getFootfallReport, DEFAULT_DEVICE_ID } from '../../services/dashboardService';
import { ICON } from '../../utils/statColors';
import { formatInt, formatEnergyMwh } from '../../utils/formatters';
import './BusinessAnalytics.css';

const RANGE_OPTIONS = [
  { value: 1,  label: 'Last 1 day' },
  { value: 7,  label: 'Last 7 days' },
  { value: 14, label: 'Last 14 days' },
  { value: 30, label: 'Last 30 days' },
  { value: 90, label: 'Last 90 days' },
];

const BusinessAnalytics = () => {
  const [days, setDays] = useState(30);

  const report = useApi(() => getFootfallReport(DEFAULT_DEVICE_ID, days), [days]);

  if (report.loading) return <LoadingSpinner fullPage text="Loading analytics…" />;

  if (report.empty) {
    return (
      <div className="business-analytics">
        <Header title="Analytics" subtitle={`Tile ${DEFAULT_DEVICE_ID} · pedestrian analytics`} />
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
      <div className="business-analytics">
        <Header title="Analytics" subtitle={`Tile ${DEFAULT_DEVICE_ID} · pedestrian analytics`} />
        <div className="page-content page-enter">
          <ErrorState error={report.error} onRetry={report.refetch} />
        </div>
      </div>
    );
  }

  const R = report.data;

  return (
    <div className="business-analytics">
      <Header
        title="Analytics"
        subtitle={`Tile ${DEFAULT_DEVICE_ID} · pedestrian activity analytics`}
        onRefresh={report.refetch}
        actions={
          <select className="biz-range-select" value={days} onChange={(e) => setDays(Number(e.target.value))}>
            {RANGE_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
        }
      />

      <div className="page-content page-enter">

        <HeadlineBanner headline={R.summary} />

        <div className="biz-stats-grid">
          <StatCard title="Total footfalls" value={formatInt(R.total_steps)} subtitle={`Across the selected ${R.days}-day period`} icon={Footprints} iconColor={ICON.primary()} />
          <StatCard title="Daily average" value={formatInt(R.daily_average_steps)} subtitle="Steps per day with recorded data" icon={CalendarDays} iconColor={ICON.info()} />
          <StatCard title="Days with data" value={formatInt(R.days_with_data)} subtitle={`of ${R.days} requested`} icon={BarChart3} iconColor={ICON.accent()} />
          <StatCard title="Energy harvested" value={formatEnergyMwh(R.total_energy_mwh)} subtitle="Across the selected period" icon={Zap} iconColor={ICON.success()} />
        </div>

        <div className="dash-row-two">
          <div className="dash-card">
            <h3 className="dash-card-title">Busiest hour</h3>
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
            <h3 className="dash-card-title">Pedestrian activity by hour</h3>
            <span className="chart-unit-tag">24-hour profile</span>
          </div>
          <HourlyProfileChart profile={R.hourly_profile} />
          <p className="dash-chart-note">
            Steps aggregated per local hour ({R.timezone}). Hover any hour for its range and total.
          </p>
        </div>

        <div className="dash-card">
          <div className="dash-card-header">
            <h3 className="dash-card-title">Activity by day part</h3>
          </div>
          <PeriodSplit periods={R.periods} />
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
            <h3 className="dash-card-title">Hourly breakdown</h3>
            <span className="chart-unit-tag">24 rows</span>
          </div>
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Hour</th>
                  <th>Steps</th>
                  <th>Share of profile</th>
                </tr>
              </thead>
              <tbody>
                {R.hourly_profile.map((p) => {
                  const share = R.total_steps
                    ? Number(((p.steps / R.hourly_profile.reduce((s, x) => s + x.steps, 0)) * 100).toFixed(1))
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

        <p className="biz-foot-note">
          All metrics on this page are calculated by the backend for tile {DEFAULT_DEVICE_ID}.
          Simulated report purchasing and payment history are available in Reports and Payments.
        </p>
      </div>
    </div>
  );
};

export default BusinessAnalytics;

