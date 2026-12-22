import { useState } from 'react';
import { Download, Footprints, CalendarDays, BarChart3, FileSpreadsheet, ShoppingBag, Info } from 'lucide-react';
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
import PaymentModal from '../../components/payments/PaymentModal';
import useApi from '../../hooks/useApi';
import {
  getFootfallReport, downloadFootfallReportCsv, DEFAULT_DEVICE_ID,
} from '../../services/dashboardService';
import { getProducts } from '../../services/paymentService';
import { saveResponseAsDownload } from '../../utils/download';
import { ICON } from '../../utils/statColors';
import { formatInt, formatEtb } from '../../utils/formatters';
import './BusinessReports.css';

const RANGE_OPTIONS = [
  { value: 1,  label: 'Last 1 day' },
  { value: 7,  label: 'Last 7 days' },
  { value: 14, label: 'Last 14 days' },
  { value: 30, label: 'Last 30 days' },
  { value: 90, label: 'Last 90 days' },
];

const rangeLabel = (days) =>
  (RANGE_OPTIONS.find((o) => o.value === days) || {}).label || `Last ${days} days`;

const BusinessReports = () => {
  const [days, setDays] = useState(7);
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState('');
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [lastOrder, setLastOrder] = useState(null);
  const { addToast } = useToast();

  const report = useApi(() => getFootfallReport(DEFAULT_DEVICE_ID, days), [days]);

  const shop = useApi(getProducts, []);

  const handleDownloadCsv = async () => {
    setDownloading(true);
    setDownloadError('');
    try {
      const res = await downloadFootfallReportCsv(DEFAULT_DEVICE_ID, days);
      const filename = await saveResponseAsDownload(
        res,
        `${DEFAULT_DEVICE_ID}-footfall-${days}d.csv`
      );
      addToast({ message: `Report downloaded: ${filename}`, type: 'success' });
    } catch (err) {
      setDownloadError(err?.message || 'Could not download the CSV report.');
      addToast({ message: 'CSV download failed. Please retry.', type: 'error' });
    } finally {
      setDownloading(false);
    }
  };

  const handleOrderPlaced = (order) => {
    setLastOrder(order);
    addToast({ message: `Order placed: ${order.product_name} (${formatEtb(order.amount_etb)})`, type: 'success' });
  };

  if (report.loading) return <LoadingSpinner fullPage text="Loading reports…" />;

  if (report.empty) {
    return (
      <div className="business-reports">
        <Header title="My Reports" subtitle={`Tile ${DEFAULT_DEVICE_ID} · footfall reports`} />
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
      <div className="business-reports">
        <Header title="My Reports" subtitle={`Tile ${DEFAULT_DEVICE_ID} · footfall reports`} />
        <div className="page-content page-enter">
          <ErrorState error={report.error} onRetry={report.refetch} />
        </div>
      </div>
    );
  }

  const R = report.data;

  return (
    <div className="business-reports">
      <Header
        title="My Reports"
        subtitle={`Tile ${DEFAULT_DEVICE_ID} · footfall reports`}
        onRefresh={() => { report.refetch(); shop.refetch(); }}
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
                Footfall report — {rangeLabel(days)}
              </h3>
              <p className="report-desc">
                Hourly footfall and harvested-energy breakdown for tile {DEFAULT_DEVICE_ID} over the
                selected period, exported as CSV.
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
          <StatCard title="Total footfalls" value={formatInt(R.total_steps)} subtitle={`Across the selected ${R.days}-day period`} icon={Footprints} iconColor={ICON.primary()} />
          <StatCard title="Daily average" value={formatInt(R.daily_average_steps)} subtitle="Steps per day with recorded data" icon={CalendarDays} iconColor={ICON.info()} />
          <StatCard title="Days with data" value={formatInt(R.days_with_data)} subtitle={`of ${R.days} requested`} icon={BarChart3} iconColor={ICON.accent()} />
        </div>

        <div className="dash-card shop-card">
          <div className="dash-card-header">
            <h3 className="dash-card-title">KinetiStep shop — detailed reports</h3>
            <span className="chart-unit-tag">Prices in ETB</span>
          </div>

        <div className="scope-note">
          <Info size={14} />
          <p>
            Products offered through the KinetiStep shop. Checkout is simulated:
            no money moves and no card details are collected.
          </p>
        </div>

          {shop.loading ? (
            <LoadingSpinner text="Loading products…" />
          ) : shop.error ? (
            <ErrorState error={shop.error} onRetry={shop.refetch} compact />
          ) : !shop.data?.products?.length ? (
            <EmptyState title="No products available" hint="The shop catalog is currently empty." />
          ) : (
            <div className="shop-products-grid">
              {shop.data.products.map((p) => (
                <div key={p.id} className="shop-product-card">
                  <div className="shop-product-head">
                    <span className="shop-product-icon"><ShoppingBag size={18} /></span>
                    <span className="shop-product-price">{formatEtb(p.price_etb)}</span>
                  </div>
                  <p className="shop-product-name">{p.name}</p>
                  <p className="shop-product-desc">{p.description}</p>
                  <span className="shop-product-format">Delivered as CSV</span>
                  <Button
                    variant="outline"
                    size="sm"
                    fullWidth
                    onClick={() => setSelectedProduct(p)}
                  >
                    Select &amp; checkout
                  </Button>
                </div>
              ))}
            </div>
          )}

          {lastOrder && (
            <div className="shop-last-order">
              <p>
                Latest order: <strong>{lastOrder.product_name}</strong> · {formatEtb(lastOrder.amount_etb)} ·
                status <strong>{lastOrder.status}</strong> (simulated) · order <code>{lastOrder.order_id}</code>
              </p>
            </div>
          )}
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
            <h3 className="dash-card-title">Pedestrian activity by hour</h3>
            <span className="chart-unit-tag">24-hour profile</span>
          </div>
          <HourlyProfileChart profile={R.hourly_profile} />
          <p className="dash-chart-note">
            Steps aggregated per local hour ({R.timezone}). The CSV download contains the full hourly rows.
          </p>
        </div>

        <p className="biz-foot-note">
          Report contents are calculated by the backend for tile {DEFAULT_DEVICE_ID}. Purchases are
          simulated by the backend shop; view completed orders in Payments.
        </p>
      </div>

      <PaymentModal
        isOpen={!!selectedProduct}
        product={selectedProduct}
        deviceId={DEFAULT_DEVICE_ID}
        onClose={() => setSelectedProduct(null)}
        onCheckedOut={handleOrderPlaced}
      />
    </div>
  );
};

export default BusinessReports;

