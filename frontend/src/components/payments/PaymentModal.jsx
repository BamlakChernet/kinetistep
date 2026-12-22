import { useState } from 'react';
import { CheckCircle, ShoppingBag, FileSpreadsheet, Download, Info } from 'lucide-react';
import Modal from '../../components/common/Modal';
import Button from '../../components/common/Button';
import { downloadOrderReport, checkout } from '../../services/paymentService';
import { saveResponseAsDownload } from '../../utils/download';
import { formatEtb } from '../../utils/formatters';
import './PaymentModal.css';

const PaymentModal = ({ isOpen, onClose, product, deviceId, onCheckedOut }) => {
  const [stage, setStage] = useState('review');
  const [order, setOrder] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState('');

  const reset = () => {
    setStage('review');
    setOrder(null);
    setErrorMsg('');
    setDownloading(false);
    setDownloadError('');
  };

  const handleClose = () => {
    const completed = stage === 'success' ? order : null;
    reset();
    onClose?.(completed);
  };

  const handleConfirm = async () => {
    setStage('processing');
    setErrorMsg('');
    try {
      const placed = await checkout({
        productId: product.id,
        deviceId,
        buyerName: null,
      });
      setOrder(placed);
      setStage('success');
      onCheckedOut?.(placed);
    } catch (err) {
      setErrorMsg(err?.message || 'Checkout failed. Please try again.');
      setStage('error');
    }
  };

  const handleDownload = async () => {
    if (!order?.order_id) return;
    setDownloading(true);
    setDownloadError('');
    try {
      const res = await downloadOrderReport(order.order_id);
      await saveResponseAsDownload(
        res,
        `${order.product_id}-${order.order_id}.csv`
      );
    } catch (err) {
      setDownloadError(err?.message || 'Could not download the purchased report.');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title={stage === 'success' ? 'Order confirmed' : 'Simulated checkout'}
      size="sm"
    >
      <div className="checkout-modal-body">
        {stage === 'review' && product && (
          <>
            <div className="checkout-product">
              <span className="checkout-product-icon"><ShoppingBag size={26} /></span>
              <div>
                <p className="checkout-product-name">{product.name}</p>
                <p className="checkout-product-desc">{product.description}</p>
              </div>
            </div>
            <div className="checkout-total">
              <span>Total</span>
              <strong>{formatEtb(product.price_etb)}</strong>
            </div>
            <p className="checkout-sim-note">
              <Info size={12} /> Simulated payment — no money moves and no card details are
              collected. Confirming places the order instantly.
            </p>
            <div className="checkout-actions">
              <Button variant="ghost" onClick={handleClose}>Cancel</Button>
              <Button variant="primary" onClick={handleConfirm}>Confirm order</Button>
            </div>
          </>
        )}

        {stage === 'processing' && (
          <div className="checkout-processing">
            <div className="checkout-spinner" />
            <p>Placing your order…</p>
          </div>
        )}

        {stage === 'error' && (
          <div className="checkout-error-block">
            <p className="checkout-error-msg">{errorMsg}</p>
            <div className="checkout-actions">
              <Button variant="ghost" onClick={handleClose}>Close</Button>
              <Button variant="primary" onClick={handleConfirm}>Retry checkout</Button>
            </div>
          </div>
        )}

        {stage === 'success' && order && (
          <div className="checkout-success">
            <div className="checkout-success-icon"><CheckCircle size={44} /></div>
            <h3>Order placed</h3>
            <p className="checkout-success-sub">
              Payment status: <strong>{order.status}</strong> · simulated
            </p>
            <div className="checkout-receipt">
              <div className="receipt-row"><span>Order ID</span><code>{order.order_id}</code></div>
              <div className="receipt-row"><span>Product</span><strong>{order.product_name}</strong></div>
              <div className="receipt-row"><span>Amount</span><strong>{formatEtb(order.amount_etb)}</strong></div>
              <div className="receipt-row">
                <span>Payment</span>
                <strong>{order.simulated ? 'Simulated · paid' : order.status}</strong>
              </div>
            </div>
            <Button
              variant="secondary"
              icon={downloading ? FileSpreadsheet : Download}
              loading={downloading}
              fullWidth
              onClick={handleDownload}
            >
              Download purchased report (CSV)
            </Button>
            {downloadError && <p className="checkout-download-error">{downloadError}</p>}
            <Button variant="primary" fullWidth onClick={handleClose}>
              Done
            </Button>
          </div>
        )}
      </div>
    </Modal>
  );
};

export default PaymentModal;
