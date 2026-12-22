import api from './client';

export const PRODUCTS = {
  INDIVIDUAL_REPORT: 'individual-report',
  HISTORICAL_REPORT: 'historical-report',
};

export const getProducts = () => api.get('/api/shop/products');

export const checkout = ({ productId, deviceId = 'tile-01', buyerName } = {}) =>
  api.post('/api/shop/checkout', {
    product_id: productId,
    device_id: deviceId,
    ...(buyerName ? { buyer_name: buyerName } : {}),
  });

export const getOrders = () => api.get('/api/shop/orders');

export const getOrder = (orderId) =>
  api.get(`/api/shop/orders/${encodeURIComponent(orderId)}`);

export const downloadOrderReport = (orderId, { raw = true } = {}) =>
  api.get(`/api/shop/orders/${encodeURIComponent(orderId)}/download`, { raw });

export default { PRODUCTS, getProducts, checkout, getOrders, getOrder, downloadOrderReport };
