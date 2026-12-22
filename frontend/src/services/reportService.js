

import { USE_MOCK }       from '../api/config';
import * as realAnalytics from '../api/analyticsApi';
import * as mock          from './mock/backendShape';

const useMock = () => USE_MOCK;

export const getFootfallReport       = (id, days = 7) => useMock() ? mock.getFootfallReport(id, days) : realAnalytics.getFootfallReport(id, days);
export const downloadFootfallReportCsv = (id, days = 7) => useMock() ? mock.downloadFootfallReportCsv(id, days) : realAnalytics.downloadFootfallReportCsv(id, days);

export default { getFootfallReport, downloadFootfallReportCsv };
