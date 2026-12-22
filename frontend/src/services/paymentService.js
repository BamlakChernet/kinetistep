

import { USE_MOCK }  from '../api/config';
import * as realShop from '../api/shopApi';
import * as mock     from './mock/backendShape';

const useMock = () => USE_MOCK;

const toSnakeCheckout = ({ productId, deviceId, buyerName } = {}) => ({
  product_id:  productId,
  device_id:   deviceId ?? 'tile-01',
  ...(buyerName ? { buyer_name: buyerName } : {}),
});

export const getProducts         = ()        => useMock() ? mock.getShopProducts()                       : realShop.getProducts();
export const checkout            = (payload) => useMock() ? mock.checkoutShop(toSnakeCheckout(payload))  : realShop.checkout(payload);
export const getOrders           = ()        => useMock() ? mock.getShopOrders()                         : realShop.getOrders();
export const getOrder            = (id)      => useMock() ? mock.getShopOrder(id)                        : realShop.getOrder(id);
export const downloadOrderReport = (id)      => useMock() ? mock.downloadShopOrderCsv(id)                : realShop.downloadOrderReport(id);

export default { getProducts, checkout, getOrders, getOrder, downloadOrderReport };
