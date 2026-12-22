

export { login, logout, verifyToken, getRolesForPhone } from './authService';
export {
  DEFAULT_DEVICE_ID,
  getHealth, getTiles, getLiveReading, getReadingLog, getTileSummary,
  getSeries, getFootfallReport, downloadFootfallReportCsv,
  getLightControl, setLightControl,
} from './dashboardService';
export { getFootfallReport as getTileReport, downloadFootfallReportCsv as downloadTileReportCsv } from './reportService';
export { getProducts, checkout, getOrders, getOrder, downloadOrderReport } from './paymentService';
export {
  getAllLocations, getLocationById, getLocationsByClient, createLocation,
  updateLocation, deleteLocation,
} from './locationService';
