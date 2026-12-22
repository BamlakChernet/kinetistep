

import { USE_MOCK } from '../api/config';
import * as realTiles     from '../api/tileApi';
import * as realAnalytics from '../api/analyticsApi';
import * as realControl   from '../api/controlApi';
import * as realHealth    from '../api/healthApi';
import * as mock          from './mock/backendShape';

const useMock = () => USE_MOCK;

export const DEFAULT_DEVICE_ID = realTiles.DEFAULT_DEVICE_ID;

export const getHealth       = ()                      => useMock() ? mock.getHealth()                        : realHealth.getHealth();
export const getTiles        = ()                      => useMock() ? mock.getTiles()                         : realTiles.getTiles();
export const getLiveReading  = (id = DEFAULT_DEVICE_ID) => useMock() ? mock.getLiveReading(id)               : realTiles.getLiveReading(id);
export const getReadingLog   = (id = DEFAULT_DEVICE_ID, limit = 50) => useMock() ? mock.getReadingLog(id, limit) : realTiles.getReadingLog(id, limit);
export const getTileSummary  = (id = DEFAULT_DEVICE_ID) => useMock() ? mock.getTileSummary(id)               : realTiles.getTileSummary(id);
export const getSeries       = (id = DEFAULT_DEVICE_ID, bucket = '5m', hours) =>
  useMock() ? mock.getSeries(id, bucket, hours) : realAnalytics.getSeries(id, bucket, hours);
export const getFootfallReport = (id = DEFAULT_DEVICE_ID, days = 7) =>
  useMock() ? mock.getFootfallReport(id, days) : realAnalytics.getFootfallReport(id, days);
export const downloadFootfallReportCsv = (id = DEFAULT_DEVICE_ID, days = 7) =>
  useMock() ? mock.downloadFootfallReportCsv(id, days) : realAnalytics.downloadFootfallReportCsv(id, days);
export const getLightControl = (id = DEFAULT_DEVICE_ID) => useMock() ? mock.getLightControl(id) : realControl.getLightControl(id);
export const setLightControl = (id = DEFAULT_DEVICE_ID, mode) =>
  useMock() ? mock.setLightControl(id, mode) : realControl.setLightControl(id, mode);

export default {
  DEFAULT_DEVICE_ID,
  getHealth, getTiles, getLiveReading, getReadingLog, getTileSummary,
  getSeries, getFootfallReport, downloadFootfallReportCsv,
  getLightControl, setLightControl,
};
