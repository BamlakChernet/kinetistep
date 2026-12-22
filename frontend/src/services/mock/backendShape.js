

const delay = (ms = 350) => new Promise((r) => setTimeout(r, ms));

const DEVICE_ID = 'tile-01';
const iso = (d) => d.toISOString().replace(/\.\d{3}Z$/, 'Z');

const rnd = (min, max, dec = 0) => {
  const v = Math.random() * (max - min) + min;
  return dec ? Number(v.toFixed(dec)) : Math.round(v);
};

let mockStepsAllTime = 14_263;
let mockMjTotal = 28_347_856;
let mockLightMode = 'auto';

const battery = { v: 6.87, pct: 72, state: 'ok' };

const liveView = () => {
  const now = new Date();
  const charging = true;
  return {
    device_id: DEVICE_ID,
    status: 'online',
    age_s: rnd(2, 40),
    received_at: iso(now),
    last_seen_at: iso(now),
    uptime_text: '26 h 23 min',
    steps_all_time: mockStepsAllTime,
    energy_mj_total: mockMjTotal,
    energy_j_total: Number((mockMjTotal / 1000).toFixed(3)),
    energy_mwh_total: Number((mockMjTotal / 3600).toFixed(4)),
    avg_mj_per_step: 1987.5,
    last_step_mj: 2655.7,
    battery_v: battery.v,
    battery_pct: battery.pct,
    battery_state: battery.state,
    battery_note: charging ? 'Charging' : 'Resting',
    charging,
    charge_ma: 12.67,
    peak_ma: 103.5,
    power_mw: 87.0,
    vcap_v: 14.12,
    light_on: mockLightMode === 'on' || (mockLightMode === 'auto' && true),
    light_mode: mockLightMode,
    rssi_dbm: -64,
    reboots: 1,
    headline:
      `${mockStepsAllTime.toLocaleString()} steps have stored ` +
      `${(mockMjTotal / 1000).toLocaleString(undefined, { maximumFractionDigits: 1 })} J ` +
      `(${(mockMjTotal / 3600).toLocaleString(undefined, { maximumFractionDigits: 2 })} mWh) ` +
      `in the battery, which is at ${battery.v.toFixed(2)} V and charging.`,
  };
};

const tilesView = () => ({
  count: 1,
  tiles: [
    {
      device_id: DEVICE_ID,
      status: 'online',
      age_s: rnd(2, 40),
      reading_count: 5124,
      last_seq: 5124,
      last_seen_at: iso(new Date()),
      relay_on: true,
      light_on: true,
      screen_on: true,
      total_steps: mockStepsAllTime,
      total_energy_mj: Number(mockMjTotal.toFixed(2)),
      energy_mwh_total: Number((mockMjTotal / 3600).toFixed(4)),
      total_seq_gaps: 3,
      reboots: 1,
      battery_v: battery.v,
      battery_pct: battery.pct,
      battery_state: battery.state,
      charging: true,
    },
  ],
});

const logRows = () => {
  const now = new Date();
  return Array.from({ length: 12 }, (_, i) => {
    const t = new Date(now.getTime() - (i + 1) * 10_000);
    const steps = rnd(0, 9);
    return {
      received_at: iso(t),
      time_local: t.toTimeString().slice(0, 8),
      steps,
      battery_v: Number((battery.v + rnd(-0.02, 0.02)).toFixed(2)),
      charge_ma: rnd(8, 45, 2),
      power_mw: rnd(60, 300, 1),
      energy_mwh: rnd(0, 8, 4),
      light_on: true,
      reboot_detected: i === 7,
      seq_gap: i === 4 ? 2 : 0,
    };
  });
};

const seriesView = (bucket, dayCount = null) => {
  let n = bucket === '5m' ? 36 : bucket === '1h' ? 24 : 14;
  if (bucket === '1d' && dayCount) n = dayCount;
  const now = new Date();
  const points = Array.from({ length: n }, (_, i) => {
    const t = new Date(now.getTime() - (n - 1 - i) * (bucket === '5m' ? 300_000 : bucket === '1h' ? 3_600_000 : 86_400_000));
    const gap = i === 5 || i === 6;
    const steps = gap ? null : rnd(0, bucket === '5m' ? 40 : bucket === '1h' ? 650 : 9000);
    return {
      start: iso(t),
      label: bucket === '1d'
        ? t.toLocaleDateString('en-US', { weekday: 'short', day: 'numeric', month: 'short' })
        : t.toTimeString().slice(0, 5),
      steps,
      energy_mwh: gap ? null : rnd(0, bucket === '5m' ? 30 : 900, 4),
      battery_v: gap ? null : Number((battery.v + rnd(-0.03, 0.03)).toFixed(2)),
      charge_ma: gap ? null : rnd(8, 45, 2),
      peak_ma: gap ? null : rnd(90, 260, 1),
      readings: gap ? 0 : rnd(1, 120),
      seq_gaps: 0,
      reboot: i === 9,
      gap,
    };
  });
  const withSteps = points.filter((p) => p.steps);
  const peak = withSteps.length
    ? withSteps.reduce((a, b) => (b.steps > a.steps ? b : a))
    : null;
  const bucketName = bucket === '5m' ? '5-minute' : bucket === '1h' ? 'Hourly' : 'Daily';
  return {
    device_id: DEVICE_ID,
    bucket,
    bucket_seconds: bucket === '5m' ? 300 : bucket === '1h' ? 3600 : 86400,
    timezone: 'Africa/Addis_Ababa (UTC+3)',
    from: points[0].start,
    to: iso(now),
    count: n,
    total_steps: withSteps.reduce((s, p) => s + p.steps, 0),
    total_energy_mwh: Number(withSteps.reduce((s, p) => s + (p.energy_mwh || 0), 0).toFixed(4)),
    peak: peak ? { label: peak.label, start: peak.start, steps: peak.steps } : null,
    note: peak
      ? `${bucketName} buckets. Busiest: ${peak.label} with ${peak.steps} steps.`
      : `${bucketName} buckets. No steps counted in this period.`,
    points,
  };
};

const summaryView = () => ({
  device_id: DEVICE_ID,
  reading_count: 5124,
  total_steps: mockStepsAllTime,
  total_energy_mj: Number(mockMjTotal.toFixed(2)),
  total_energy_mwh: Number((mockMjTotal / 3600).toFixed(4)),
  avg_energy_mj_per_step: 1987.5,
  steps_today: 6305,
  energy_today_mwh: Number((mockMjTotal / 3600 / 5).toFixed(4)),
  reboots: 1,
  seq_gaps: 3,
  timezone: 'Africa/Addis_Ababa (UTC+3)',
});

const HOUR_LABEL = (h) => `${String(h).padStart(2, '0')}:00-${String((h + 1) % 24).padStart(2, '0')}:00`;

const busyHour = (h) => {
  if (h >= 7 && h <= 9) return rnd(900, 1400);
  if (h >= 16 && h <= 19) return rnd(800, 1300);
  if (h >= 10 && h <= 15) return rnd(300, 700);
  if (h >= 5 && h <= 21) return rnd(80, 300);
  return rnd(0, 40);
};

export const getHealth = async () => {
  await delay(200);
  return {
    ok: true,
    service: 'Smart Tile Backend (mock)',
    version: '0.2.0',
    server_time: iso(new Date()),
    timezone: 'Africa/Addis_Ababa (UTC+3)',
    tiles: 1,
  };
};

export const getTiles = async () => { await delay(); return tilesView(); };

export const getLiveReading = async () => { await delay(); return liveView(); };

export const getReadingLog = async (deviceId, limit = 50) => {
  await delay();
  return { device_id: deviceId ?? DEVICE_ID, count: Math.min(12, limit), readings: logRows().slice(0, limit) };
};

export const getTileSummary = async (deviceId) => {
  await delay();
  return { ...summaryView(), device_id: deviceId ?? DEVICE_ID };
};

export const getSeries = async (deviceId, bucket = '5m', hours) => {
  await delay();

  const dayCount = hours ? Math.max(1, Math.min(90, Math.round(hours / 24))) : null;
  const shape = seriesView(bucket, dayCount);
  return { ...shape, device_id: deviceId ?? DEVICE_ID };
};

export const getLightControl = async (deviceId) => {
  await delay(150);
  return {
    device_id: deviceId ?? DEVICE_ID,
    light_mode: mockLightMode,
    updated_at: iso(new Date()),
    note: 'Mock mode: mode kept in memory only.',
  };
};

export const setLightControl = async (deviceId, lightMode) => {
  await delay(250);
  mockLightMode = lightMode;
  return getLightControl(deviceId);
};

export const getFootfallReport = async (deviceId, days = 7) => {
  await delay();
  const d = Math.max(1, Math.min(90, Number(days) || 7));
  const hourly = Array.from({ length: 24 }, (_, h) => ({ hour: h, label: HOUR_LABEL(h), steps: busyHour(h) }));
  const profileTotal = hourly.reduce((s, p) => s + p.steps, 0);
  const total = profileTotal * Math.max(1, Math.floor(d / 2) + 1);
  const daily = Array.from({ length: d }, (_, i) => {
    const t = new Date(Date.now() - (d - 1 - i) * 86_400_000);
    return { date: t.toISOString().slice(0, 10), steps: rnd(5200, 7400) };
  });
  const peakHourIdx = hourly.reduce((b, p, i) => (p.steps > hourly[b].steps ? i : b), 0);
  const busiest = daily.reduce((b, x) => (x.steps > b.steps ? x : b), daily[0]);
  const periodOf = (h) => (h >= 5 && h < 12 ? 'morning' : h >= 12 && h < 16 ? 'afternoon' : h >= 16 && h < 22 ? 'evening' : 'night');
  const periodSteps = { morning: 0, afternoon: 0, evening: 0, night: 0 };
  hourly.forEach((p) => { periodSteps[periodOf(p.hour)] += p.steps; });
  const periods = Object.fromEntries(
    Object.entries(periodSteps).map(([k, v]) => [k, { steps: v, share_pct: Number(((v / profileTotal) * 100).toFixed(1)) }])
  );
  const daysWithData = daily.filter((x) => x.steps > 0).length;
  return {
    device_id: deviceId ?? DEVICE_ID,
    days: d,
    timezone: 'Africa/Addis_Ababa (UTC+3)',
    total_steps: total,
    total_energy_mwh: Number((total * 2).toFixed(4)),
    days_with_data: daysWithData,
    daily_average_steps: Number((daily.reduce((s, x) => s + x.steps, 0) / daysWithData).toFixed(1)),
    peak_hour: { hour: peakHourIdx, label: HOUR_LABEL(peakHourIdx), steps: hourly[peakHourIdx].steps },
    busiest_day: { date: busiest.date, steps: busiest.steps },
    periods,
    hourly_profile: hourly,
    daily,
    summary:
      `${total.toLocaleString()} steps over ${daysWithData} day(s) with data. ` +
      `Busiest hour ${HOUR_LABEL(peakHourIdx)} (${hourly[peakHourIdx].steps.toLocaleString()} steps). ` +
      `Busiest day ${busiest.date} (${busiest.steps.toLocaleString()} steps).`,
  };
};

export const downloadFootfallReportCsv = async (deviceId, days = 7) => {
  await delay(600);
  const id = deviceId ?? DEVICE_ID;
  const d = Math.max(1, Math.min(90, Number(days) || 7));

  const rows = [];
  for (let i = d - 1; i >= 0; i--) {
    const date = new Date(Date.now() - i * 86_400_000).toISOString().slice(0, 10);
    for (let h = 0; h < 24; h++) {
      const steps = busyHour(h);
      rows.push([id, date, String(h).padStart(2, '0'), steps, Number((steps * 0.2).toFixed(4))]);
    }
  }

  const escapeCell = (v) => {
    const s = v == null ? '' : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}" ` : s;
  };

  const csv = [
    'device_id,date_local,hour_local,steps,energy_mwh',
    ...rows.map((r) => r.map(escapeCell).join(',')),
  ].join('\n');

  return new Response(csv, {
    status: 200,
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${id}-footfall-${d}d.csv"`,
    },
  });
};

export default {
  getHealth, getTiles, getLiveReading, getReadingLog, getTileSummary,
  getSeries, getLightControl, setLightControl, getFootfallReport,
  downloadFootfallReportCsv,
};

const SHOP_PRODUCTS = {
  'individual-report': {
    id: 'individual-report',
    name: 'Individual location report',
    description: 'Hourly footfall breakdown, morning vs evening split and peak activity window (last 7 days).',
    price_etb: 450,
    days: 7,
  },
  'historical-report': {
    id: 'historical-report',
    name: 'Historical footfall report',
    description: 'Hourly footfall for the last 30 days, exported as CSV for site planning.',
    price_etb: 650,
    days: 30,
  },
};

const SIM_NOTE = 'Simulated payment: no money moved and no card details are collected.';

const mockOrders = new Map();

const orderView = (o) => {
  const product = SHOP_PRODUCTS[o.product_id];
  return {
    order_id: o.id,
    device_id: o.device_id,
    product_id: o.product_id,
    product_name: product.name,
    amount_etb: o.amount_etb,
    status: o.status,
    simulated: true,
    created_at: iso(o.created_at),
    download_url: `/api/shop/orders/${o.id}/download`,
    note: SIM_NOTE,
  };
};

export const getShopProducts = async () => {
  await delay();
  return {
    simulated: true,
    currency: 'ETB',
    note: SIM_NOTE,
    products: Object.values(SHOP_PRODUCTS),
  };
};

export const checkoutShop = async ({ product_id, device_id, buyer_name } = {}) => {
  await delay(700);
  if (!SHOP_PRODUCTS[product_id]) {
    throw new Error(`Unknown product_id: ${product_id}`);
  }
  const product = SHOP_PRODUCTS[product_id];
  const id = Array.from({ length: 12 }, () =>
    Math.floor(Math.random() * 16).toString(16)
  ).join('');
  const order = {
    id,
    device_id: device_id ?? DEVICE_ID,
    product_id,
    amount_etb: product.price_etb,
    status: 'paid',
    created_at: new Date(),
    buyer_name: buyer_name ?? null,
  };
  mockOrders.set(id, order);
  return orderView(order);
};

export const downloadShopOrderCsv = async (orderId) => {
  await delay(500);
  const order = mockOrders.get(orderId);
  if (!order) throw new Error('Order not found');
  const days = SHOP_PRODUCTS[order.product_id].days;
  const id = order.device_id;
  const rows = [];
  for (let i = days - 1; i >= 0; i--) {
    const date = new Date(Date.now() - i * 86_400_000).toISOString().slice(0, 10);
    for (let h = 0; h < 24; h++) {
      const steps = busyHour(h);
      rows.push([id, date, String(h).padStart(2, '0'), steps, Number((steps * 0.2).toFixed(4))]);
    }
  }
  const escapeCell = (v) => {
    const s = v == null ? '' : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}" ` : s;
  };
  const csv = [
    'device_id,date_local,hour_local,steps,energy_mwh',
    ...rows.map((r) => r.map(escapeCell).join(',')),
  ].join('\n');
  return new Response(csv, {
    status: 200,
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${order.product_id}-${order.id}.csv"`,
    },
  });
};

export const getShopOrders = async () => {
  await delay();
  const all = Array.from(mockOrders.values())
    .sort((a, b) => b.created_at - a.created_at)
    .slice(0, 50);
  return { simulated: true, count: all.length, orders: all.map(orderView) };
};

export const getShopOrder = async (orderId) => {
  await delay(250);
  const order = mockOrders.get(orderId);
  if (!order) {
    const err = new Error('Order not found');
    err.kind = 'not_found';
    err.status = 404;
    throw err;
  }
  return orderView(order);
};
