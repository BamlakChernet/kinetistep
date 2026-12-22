import { useState } from 'react';
import { Download, ReceiptText } from 'lucide-react';
import Header from '../../components/layout/Header';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorState from '../../components/common/ErrorState';
import EmptyState from '../../components/common/EmptyState';
import Button from '../../components/common/Button';
import { useToast } from '../../components/common/Toast';
import useApi from '../../hooks/useApi';
import { getOrders, downloadOrderReport } from '../../services/paymentService';
import { saveResponseAsDownload } from '../../utils/download';
import { formatEtb, formatIsoUtc } from '../../utils/formatters';
import './BusinessPayments.css';

const BusinessPayments = () => {
  const orders = useApi(getOrders, []);
  const [downloadingId, setDownloadingId] = useState(null);
  const [failedId,      setFailedId]      = useState(null);
  const { addToast } = useToast();

  const handleDownload = async (order) => {
    setDownloadingId(order.order_id);
    setFailedId(null);
    try {
      const res = await downloadOrderReport(order.order_id);
      const filename = await saveResponseAsDownload(
        res,
        `${order.product_id}-${order.order_id}.csv`
      );
      addToast({ message: `Downloaded ${filename}`, type: 'success' });
    } catch (err) {
      setFailedId(order.order_id);
      const msg =
        err?.status === 403
          ? 'You do not have access to this report.'
          : 'Could not download this report. Please retry.';
      addToast({ message: msg, type: 'error' });
    } finally {
      setDownloadingId(null);
    }
  };

  if (orders.loading) return <LoadingSpinner fullPage text="Loading payment history…" />;

  if (orders.empty) {
    return (
      <div className="business-payments">
        <Header title="Payment History" subtitle="Your purchased reports" />
        <div className="page-content page-enter">
          <EmptyState
            title="No purchases yet"
            hint="Complete a simulated checkout from the Reports page shop; your orders appear here."
          />
        </div>
      </div>
    );
  }

  if (orders.error) {

    const isSessionError =
      orders.error?.status === 401 || orders.error?.kind === 'unauthorized';
    return (
      <div className="business-payments">
        <Header title="Payment History" subtitle="Your purchased reports" />
        <div className="page-content page-enter">
          {isSessionError ? (
            <EmptyState
              title="Session expired"
              hint="Your session has expired. Redirecting you to sign in…"
            />
          ) : (
            <ErrorState error={orders.error} onRetry={orders.refetch} />
          )}
        </div>
      </div>
    );
  }

  const list = orders.data?.orders ?? [];
  const totalSpent = list.reduce((s, o) => s + (o.amount_etb || 0), 0);

  return (
    <div className="business-payments">
      <Header
        title="Payment History"
        subtitle="Your purchased reports"
        onRefresh={orders.refetch}
      />

      <div className="page-content page-enter">

        <div className="payment-summary">
          <div className="payment-summary-card">
            <ReceiptText size={20} style={{ color: 'var(--color-primary)' }} />
            <div>
              <span className="psc-label">Orders</span>
              <span className="psc-value">{list.length}</span>
            </div>
          </div>
          <div className="payment-summary-card">
            <Download size={20} style={{ color: 'var(--color-success)' }} />
            <div>
              <span className="psc-label">Total spent</span>
              <span className="psc-value">{formatEtb(totalSpent)}</span>
            </div>
          </div>
        </div>

        <div className="dash-card">
          <div className="dash-card-header">
            <h3 className="dash-card-title">Purchase history</h3>
            <span className="chart-unit-tag">Download format: CSV</span>
          </div>

          {list.length === 0 ? (
            <EmptyState
              title="No purchases yet"
              hint="Complete a simulated checkout from the Reports page shop; your orders appear here."
            />
          ) : (
            <div className="table-wrapper">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Order ID</th>
                    <th>Product</th>
                    <th>Amount</th>
                    <th>Status</th>
                    <th>Placed at</th>
                    <th>Report</th>
                  </tr>
                </thead>
                <tbody>
                  {list.map((o) => (
                    <tr key={o.order_id}>
                      <td><code className="order-id">{o.order_id}</code></td>
                      <td className="order-product">{o.product_name}</td>
                      <td className="order-amount">{formatEtb(o.amount_etb)}</td>
                      <td>
                        <span className="badge badge-success">
                          <span className="badge-dot" />
                          Simulated · {o.status}
                        </span>
                      </td>
                      <td className="order-date">{formatIsoUtc(o.created_at)}</td>
                      <td>
                        <Button
                          variant="secondary"
                          size="sm"
                          icon={Download}
                          loading={downloadingId === o.order_id}
                          disabled={o.status !== 'paid'}
                          onClick={() => handleDownload(o)}
                        >
                          Download CSV
                        </Button>
                        {failedId === o.order_id && (
                          <p className="order-download-error">Download failed — retry</p>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <p className="biz-foot-note">
          Payments are simulated — no money moves and no card details are collected.
        </p>
      </div>
    </div>
  );
};

export default BusinessPayments;
