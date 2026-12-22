import api from './client';

export const BUCKETS = ['5m', '1h', '1d'];

export const getSeries = (deviceId = 'tile-01', bucket = '5m', hours) =>
  api.get(`/api/tiles/${encodeURIComponent(deviceId)}/series`, {
    query: { bucket, hours },
  });

export const getFootfallReport = (deviceId = 'tile-01', days = 7) =>
  api.get(`/api/tiles/${encodeURIComponent(deviceId)}/report`, { query: { days } });

export const downloadFootfallReportCsv = (deviceId = 'tile-01', days = 7, { raw = true } = {}) =>
  api.get(`/api/tiles/${encodeURIComponent(deviceId)}/report.csv`, { query: { days }, raw });

export default { BUCKETS, getSeries, getFootfallReport, downloadFootfallReportCsv };
