

export const formatInt   = (n)       => n == null || Number.isNaN(Number(n)) ? '–' : Math.round(Number(n)).toLocaleString();
export const formatNum   = (n, dec = 2) => n == null || Number.isNaN(Number(n)) ? '–' : Number(n).toFixed(dec);

export const formatEnergyMwh = (mwh) => {
  if (mwh == null || Number.isNaN(Number(mwh))) return '–';
  const v = Number(mwh);
  if (v >= 1_000_000) return `${formatNum(v / 1_000_000, 3)} kWh`;
  if (v >= 1_000)     return `${formatNum(v / 1_000, 2)} Wh`;
  return `${formatNum(v, v >= 100 ? 1 : 3)} mWh`;
};

export const formatEnergyMj = (mj) => {
  if (mj == null || Number.isNaN(Number(mj))) return '–';
  const v = Number(mj);
  return v >= 1000 ? `${formatNum(v / 1000, 2)} J` : `${formatNum(v, 1)} mJ`;
};

export const formatEnergyJ = (j) => formatNum(j, 1) === '–' ? '–' : `${formatNum(j, 1)} J`;

export const formatVoltage   = (v)        => v  == null || Number.isNaN(Number(v))  ? '–' : `${Number(v).toFixed(2)} V`;
export const formatCurrentMa = (ma, dec = 1) => ma == null || Number.isNaN(Number(ma)) ? '–' : `${Number(ma).toFixed(dec)} mA`;
export const formatPowerMw   = (mw)       => mw == null || Number.isNaN(Number(mw)) ? '–' : `${Number(mw).toFixed(1)} mW`;
export const formatBatteryPct = (pct)     => pct == null || Number.isNaN(Number(pct)) ? '–' : `${Math.round(Number(pct))} %`;

export const formatStatusPill = (status, ageS) => {
  if (status === 'online')  return 'Live';
  if (status === 'stale')   return `Stale · last seen ${formatInt(ageS)} s ago`;
  if (status === 'offline') return `Offline · last seen ${Math.round(Number(ageS || 0) / 60)} min ago`;
  return status ?? '–';
};

export const formatRssi = (dbm) => dbm == null ? '–' : `${dbm} dBm`;

export const formatIsoUtc = (iso) => {
  if (!iso) return '–';
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '–' : d.toLocaleString();
};

export const formatIsoUtcTime = (iso) => {
  if (!iso) return '–';
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '–' : d.toLocaleTimeString();
};

export const formatEtb = (amount) =>
  amount == null || Number.isNaN(Number(amount))
    ? '–'
    : `ETB ${Math.round(Number(amount)).toLocaleString()}`;

export const formatEnergy   = (kwh) => kwh >= 1000 ? `${formatNum(kwh / 1000, 2)} MWh` : `${formatNum(kwh, 2)} kWh`;
export const formatCurrency = (amount, currency = 'ETB') => `${currency} ${Math.round(Number(amount) || 0).toLocaleString()}`;
export const formatDate     = (dateStr) => dateStr == null ? '–' : new Date(dateStr).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });

export const formatRelativeTime = (dateStr) => {
  if (!dateStr) return '–';
  const diff = Date.now() - new Date(dateStr).getTime();
  if (Number.isNaN(diff)) return '–';
  const mins = Math.floor(diff / 60000);
  if (mins < 1)  return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24)  return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
};

export const formatNumber  = (n, dec = 0) => n == null || Number.isNaN(Number(n)) ? '–' : Number(n).toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec });
export const formatPercent = (n)          => n == null || Number.isNaN(Number(n)) ? '–' : `${Number(n).toFixed(1)}%`;
export const truncate      = (str, len = 32) => str == null ? '' : str.length > len ? `${str.slice(0, len)}…` : str;
