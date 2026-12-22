import { useState } from 'react';
import { Download, Footprints, CalendarDays, BarChart3, Zap, FileSpreadsheet } from 'lucide-react';
import Header from '../../components/layout/Header';
import StatCard from '../../components/common/StatCard';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorState from '../../components/common/ErrorState';
import EmptyState from '../../components/common/EmptyState';
import Button from '../../components/common/Button';
import { useToast } from '../../components/common/Toast';
import HeadlineBanner from '../../components/dashboard/HeadlineBanner';
import DailyTrendChart from '../../components/analytics/DailyTrendChart';
import HourlyProfileChart from '../../components/analytics/HourlyProfileChart';
import useApi from '../../hooks/useApi';
import {
  getFootfallReport, downloadFootfallReportCsv, DEFAULT_DEVICE_ID,
} from '../../services/dashboardService';
import { saveResponseAsDownload } from '../../utils/download';
import { ICON } from '../../utils/statColors';
import { formatInt, formatEnergyMwh } from '../../utils/formatters';
import './AdminReports.css';

const RANGE_OPTIONS = [
  { value: 1,  label: 'Last 1 day' },
  { value: 7,  label: 'Last 7 days' },
  { value: 14, label: 'Last 14 days' },
  { value: 30, label: 'Last 30 days' },
  { value: 90, label: 'Last 90 days' },
];

const rangeLabel = (days) =>
  (RANGE_OPTIONS.find((o) => o.value === days) || {}).label || `Last ${days} days`;

const AdminReports = () => {
  const [days, setDays] = useState(7);
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState('');
  const { addToast } = useToast();

  const report = useApi(() => getFootfallReport(DEFAULT_DEVICE_ID, days), [days]);

  const handleDownloadCsv = async () => {
    setDownloading(true);
    setDownloadError('');
    try {
      const res = await downloadFootfallReportCsv(DEFAULT_DEVICE_ID, days);
      const filename = await saveResponseAsDownload(
        res,
        `${DEFAULT_DEVICE_ID}-footfall-${days}d.csv`
      );
      addToast({ message: `Footfall CSV saved: ${filename}`, type: 'success' });
    } catch (err) {
      setDownloadError(err?.message || 'Could not download the footfall CSV.');
      addToast({ message: 'CSV download failed. Please retry.', type: 'error' });
    } finally {
      setDownloading(false);
    }
  };

  if (report.loading) return <LoadingSpinner fullPage text="Loading reports…" />;

  if (report.empty) {
    return (
      <div className="admin-reports">
        <Header title="Reports" subtitle={`Tile ${DEFAULT_DEVICE_ID} · footfall report exports`} />
        <div className="page-content page-enter">
          <EmptyState
            title="Waiting for data from the tile"
            hint="The backend has no readings for this tile yet. Reports will be available as soon as the tile uploads."
          />
        </div>
      </div>
    );
  }

  if (report.error) {
    return (
      <div className="admin-reports">
        <Header title="Reports" subtitle={`Tile ${DEFAULT_DEVICE_ID} · footfall report exports`} />
        <div className="page-content page-enter">
          <ErrorState error={report.error} onRetry={report.refetch} />
        </div>
      </div>
    );
  }

  const R = report.data;
  const profileTotal = (R.hourly_profile || []).reduce((s, p) => s + (p.steps || 0), 0);

  return (
    <div className="admin-reports">
      <Header
        title="Reports"
        subtitle={`Tile ${DEFAULT_DEVICE_ID} · free footfall report exports`}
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

        <div className="dash-card report-download-card">
          <div className="report-download-head">
            <div className="report-file-icon">
              <FileSpreadsheet size={26} />
            </div>
            <div className="report-download-info">
              <h3 className="report-title">
                Footfall CSV export — {rangeLabel(days)}
              </h3>
              <p className="report-desc">
                Free hourly footfall and harvested-energy rows for tile {DEFAULT_DEVICE_ID}{' '}
                over the selected period, exported as CSV. One row per local hour
                (device_id, date, hour, steps, energy_mwh).
              </p>
              <p className="report-meta">
                📅 {rangeLabel(days)} · 🧭 {R.timezone} · 🔢 {formatInt(R.total_steps)} steps in period
              </p>
            </div>
            <div className="report-download-actions">
              <Button
                variant="primary"
                size="md"
                icon={Download}
                loading={downloading}
                onClick={handleDownloadCsv}
              >
                Download CSV
              </Button>
              {downloadError && <p className="report-download-error">{downloadError}</p>}
            </div>
          </div>
        </div>

        <div className="biz-stats-grid">
          <StatCard title="Total footfalls" value={formatInt(R.total_steps)} subtitle={`${rangeLabel(days)} · ${R.days_with_data} day(s) with data`} icon={Footprints} iconColor={ICON.primary()} />
          <StatCard title="Average daily footfalls" value={formatInt(R.daily_average_steps)} subtitle="Steps per day with recorded data" icon={CalendarDays} iconColor={ICON.info()} />
          <StatCard title="Days with recorded data" value={formatInt(R.days_with_data)} subtitle={`of ${R.days} requested`} icon={BarChart3} iconColor={ICON.accent()} />
          <StatCard title="Total harvested energy" value={formatEnergyMwh(R.total_energy_mwh)} subtitle="Across the selected period" icon={Zap} iconColor={ICON.success()} />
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
            <h3 className="dash-card-title">Hourly activity breakdown</h3>
            <span className="chart-unit-tag">24-hour profile</span>
          </div>
          <HourlyProfileChart profile={R.hourly_profile} />
          <div className="table-wrapper hour-table-wrap">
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
          <p className="dash-chart-note">
            Steps aggregated per local hour ({R.timezone}). The CSV export contains these hourly rows.
          </p>
        </div>

        <p className="biz-foot-note">
          All report contents are calculated by the backend for tile {DEFAULT_DEVICE_ID}.
          Purchasable detailed reports are a Business Client capability in this application.
        </p>
      </div>
    </div>
  );
};

export default AdminReports;

