# API reference for the dashboard

Base URL: `http://<server>:8000`. All responses are JSON unless noted. Tile id
in the examples: `tile-01`. Interactive version: `/docs`.

**Rule for the frontend: do not calculate, just render.** Units, totals,
status, bucketing, sorting and sentences all come from the server.
Timestamps are ISO 8601 UTC ending in `Z`; `time_local` / `label` are already
in Addis Ababa time (UTC+3).

| Method and path | Use for |
|---|---|
| `GET /api/health` | Connect button / status check: `ok`, `version`, `server_time` |
| `GET /api/tiles` | List of tiles with `status`, battery, totals (only `tile-01` in the demo) |
| `GET /api/tiles/{id}/live` | KPI cards, top sentence, street-light lamp. Poll every 5 s |
| `GET /api/tiles/{id}/series?bucket=5m\|1h\|1d&hours=N` | Both charts. Poll every 15 s |
| `GET /api/tiles/{id}/log?limit=12` | "Recent uploads" table, newest first |
| `GET /api/tiles/{id}/summary` | Lifetime and "today" totals |
| `GET /api/tiles/{id}/report?days=7` | Footfall report: peak hour, day parts, daily totals |
| `GET /api/tiles/{id}/report.csv?days=7` | CSV download (hourly rows) |
| `GET /api/tiles/{id}/control` | Current street-light mode |
| `PUT /api/tiles/{id}/control` | Body `{"light_mode": "auto" \| "on" \| "off"}` |
| `GET /api/shop/products` | Simulated shop: report list and prices (ETB) |
| `POST /api/shop/checkout` | Body `{"product_id": "individual-report" \| "historical-report"}`. Simulated payment, returns `order_id` and `download_url` |
| `GET /api/shop/orders`, `/orders/{id}`, `/orders/{id}/download` | Orders and the CSV they unlock |
| `POST /api/readings` | ESP32 only |

Errors: `404` = no data for this tile yet (show "waiting for data"), `422` = bad parameter.

## /live (card fields)

`status` is `online`, `stale` or `offline`. The raw ESP32 fields (`seq`,
`steps_total`, `vbat_v`, ...) are also present but the cards should use the
fields below.

```json
{
  "device_id": "tile-01",
  "status": "online",
  "age_s": 41,
  "last_seen_at": "2026-12-19T16:31:53Z",
  "uptime_text": "26 h 23 min",
  "steps_all_time": 14263,
  "energy_mwh_total": 7874.4043,
  "energy_j_total": 28347.856,
  "avg_mj_per_step": 1987.5,
  "last_step_mj": 2655.7,
  "battery_v": 6.87,
  "battery_pct": 72,
  "battery_state": "ok",
  "battery_note": "Charging",
  "charging": true,
  "charge_ma": 12.67,
  "peak_ma": 103.5,
  "power_mw": 87.0,
  "vcap_v": 14.12,
  "light_on": true,
  "light_mode": "auto",
  "screen_on": true,
  "rssi_dbm": -64,
  "reboots": 1,
  "headline": "14,263 steps have stored 28,347.9 J (7,874.40 mWh) in the battery, which is at 6.87 V and charging."
}
```

## /series

Fixed-length ascending points. A point with `"gap": true` has `null` values:
draw it as "no data", never as zero. `reboot: true` marks a bucket where the
tile restarted.

```json
{
  "device_id": "tile-01",
  "bucket": "1h",
  "bucket_seconds": 3600,
  "timezone": "Africa/Addis_Ababa (UTC+3)",
  "from": "2026-12-19T14:00:00Z",
  "to": "2026-12-19T17:00:00Z",
  "count": 3,
  "total_steps": 1627,
  "total_energy_mwh": 912.0482,
  "peak": {
    "label": "18:00",
    "start": "2026-12-19T15:00:00Z",
    "steps": 658
  },
  "note": "Hourly buckets. Busiest: 18:00 with 658 steps.",
  "points": [
    {
      "start": "2026-12-19T15:00:00Z",
      "label": "18:00",
      "steps": 658,
      "energy_mwh": 369.3308,
      "battery_v": 6.92,
      "charge_ma": 26.79,
      "peak_ma": 259.1,
      "readings": 120,
      "seq_gaps": 0,
      "reboot": false,
      "gap": false
    },
    {
      "start": "2026-12-19T16:00:00Z",
      "label": "19:00",
      "steps": 338,
      "energy_mwh": 192.9932,
      "battery_v": 6.89,
      "charge_ma": 27.39,
      "peak_ma": 259.0,
      "readings": 64,
      "seq_gaps": 0,
      "reboot": false,
      "gap": false
    }
  ]
}
```

## /log rows (subset)

```json
{
  "received_at": "2026-12-19T16:31:53Z",
  "time_local": "19:31:53",
  "steps": 2,
  "battery_v": 6.87,
  "charge_ma": 12.67,
  "power_mw": 87.0,
  "energy_mwh": 1.4754,
  "light_on": true,
  "reboot_detected": false,
  "seq_gap": 0
}
```

## /report (shortened)

```json
{
  "days": 2,
  "total_steps": 13576,
  "days_with_data": 2,
  "daily_average_steps": 6788.0,
  "peak_hour": {
    "hour": 16,
    "label": "16:00-17:00",
    "steps": 1348
  },
  "busiest_day": {
    "date": "2026-12-18",
    "steps": 7271
  },
  "periods": {
    "morning": {
      "steps": 5720,
      "share_pct": 42.1
    },
    "afternoon": {
      "steps": 2348,
      "share_pct": 17.3
    },
    "evening": {
      "steps": 5258,
      "share_pct": 38.7
    },
    "night": {
      "steps": 250,
      "share_pct": 1.8
    }
  },
  "summary": "13,576 steps over 2 day(s) with data. Busiest hour 16:00-17:00 (1,348 steps). Busiest day 2026-12-18 (7,271 steps).",
  "hourly_profile": [
    {
      "hour": 0,
      "label": "00:00-01:00",
      "steps": 32
    },
    {
      "hour": 1,
      "label": "01:00-02:00",
      "steps": 95
    },
    "..."
  ],
  "daily": [
    {
      "date": "2026-12-18",
      "steps": 7271
    },
    {
      "date": "2026-12-19",
      "steps": 6305
    }
  ]
}
```

## Notes

- `steps_all_time` / `energy_*_total` add up per-send deltas, so reboots do not reset them.
- `last_step_mj` and `avg_mj_per_step` are `null` until a step has been counted.
- `light_on` is the tile's `relay_on`. `light_mode` is what the dashboard asked for;
  the real light only follows it if the firmware reads `light_mode` from the reply to `POST /api/readings`.
- `/api/shop/*` is simulated: no payment is taken and no card details are accepted.
