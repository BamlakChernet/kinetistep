import api from './client';

export const DEFAULT_DEVICE_ID = 'tile-01';

export const getTiles = () => api.get('/api/tiles');

export const getLiveReading = (deviceId = DEFAULT_DEVICE_ID) =>
  api.get(`/api/tiles/${encodeURIComponent(deviceId)}/live`);

export const getReadingLog = (deviceId = DEFAULT_DEVICE_ID, limit = 50) =>
  api.get(`/api/tiles/${encodeURIComponent(deviceId)}/log`, { query: { limit } });

export const getTileSummary = (deviceId = DEFAULT_DEVICE_ID) =>
  api.get(`/api/tiles/${encodeURIComponent(deviceId)}/summary`);

export default { DEFAULT_DEVICE_ID, getTiles, getLiveReading, getReadingLog, getTileSummary };
