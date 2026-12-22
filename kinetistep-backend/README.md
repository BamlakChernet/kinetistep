# KinetiStep backend (FastAPI)

Backend for the Smart Tile demo: the ESP32 posts readings, this server stores
them in SQLite and serves display-ready numbers for the dashboard. One tile
(`tile-01`), no Firebase, payments are simulated.

## Run it

```bash
uv sync                                   # installs fastapi, sqlmodel, uvicorn (+ pytest, httpx for dev)
uv run uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

Open <http://127.0.0.1:8000/> for the demo dashboard (Daniel's design wired to
this API) and <http://127.0.0.1:8000/docs> for the interactive API docs.

Without `uv`: `pip install fastapi sqlmodel uvicorn` then `python -m uvicorn main:app --reload`.

## Deploy on Render (Free Web Service)

Create a **Web Service** connected to `https://github.com/BamlakChernet/kinetistep` with:

| Setting | Value |
|---|---|
| Root Directory | `kinetistep-backend` |
| Runtime | Python (set `PYTHON_VERSION` matching `pyproject.toml`, `>=3.14`) |
| Build Command | `pip install uv && uv sync --frozen --no-dev` |
| Start Command | `uv run --no-dev uvicorn main:app --host 0.0.0.0 --port $PORT` |
| Health Check Path | `/api/health` |

Required environment variables (set in the Render dashboard, never commit `.env`):

- `ENVIRONMENT=production` (enforces a strong `JWT_SECRET` and disables the automatic localhost CORS regex)
- `JWT_SECRET=<strong-random-value>` (generate with `python -c "import secrets; print(secrets.token_hex(32))"`)
- `JWT_EXPIRE_MINUTES=1440` (optional; default is `1440`)
- `ALLOWED_ORIGINS=https://<your-frontend-domain>` (comma-separated list of allowed frontend origins)

**SQLite free-tier note:** This backend uses local SQLite (`smart_tile.db`). On Render's free web service, the filesystem is ephemeral, so SQLite data (registered users, orders, and tile readings) resets when the service restarts, redeploys, or spins down.

## Demo in 3 commands

```bash
python seed_demo.py --hours 48 --reset            # 48 h of history (stop the server first)
uv run uvicorn main:app --host 0.0.0.0            # terminal 1
python simulate_esp32.py --fast                   # terminal 2: live tile, 10x faster
```

Extras for the simulator:

- `--reboot-every 40` makes the tile reboot (counters reset, red bar on the chart).
- `--outage-every 25 --outage-len 3` simulates a Wi-Fi drop: steps are delivered
  in one catch-up send and the backend records a `seq_gap`.
- Click Auto / On / Off on the dashboard: the simulator reads `light_mode` from
  the server reply and flips `relay_on`.

## Tests

```bash
PYTEST_DISABLE_PLUGIN_AUTOLOAD=1 uv run pytest -q     # the env var avoids the ROS 2 plugin clash
```

## What the server calculates (so the frontend does not)

| Concern | Where |
|---|---|
| mJ to J / mWh, power = V x I, energy per step (null when no steps) | `derive.py` |
| `status` online / stale / offline, `age_s`, battery %, battery state, `charging` | `derive.py` |
| Ready-made `headline` sentence, `uptime_text`, `time_local` | `derive.py` |
| 5 min / hourly / daily buckets on the Addis Ababa clock, peak, null gaps | `analytics.py` |
| Hourly profile, morning / afternoon / evening split, busiest hour and day, CSV | `analytics.py` |

Rules worth knowing:

- Totals add up `steps_delta` and `energy_mj_delta`. They never use `steps_total`,
  which resets to 0 when the tile reboots.
- Times go out as ISO 8601 UTC with a `Z`. Buckets and "today" use UTC+3.
- A bucket with no readings is a gap (`gap: true`, values `null`), never 0.
- The ESP32 batches steps while offline, so after an outage one reading carries
  the whole gap and lands in the bucket where it arrived.
- Battery gauge uses `v_bus_v` (INA219), not the noisier ADC `vbat_v`.
  Thresholds: cut-off 6.0 V, restore 6.3 V, gauge 6.0 to 7.2 V (`derive.py`).

## Scope notes

- **Street light control is stored on the server only.** Kaleab's spec is
  one-way. `PUT /api/tiles/{id}/control` saves the mode and `POST /api/readings`
  returns it as `light_mode`. It only changes the real light if the firmware
  reads that field. Also confirm that `relay_on` really is the street light.
- **Payments are simulated** (`/api/shop/*`): no gateway, no card data, orders
  are just rows marked paid, and the "download" is the footfall CSV.
- **Hosting:** the dashboard page is served by this server, so there is no CORS
  or mixed-content problem. A page on the https ai.studio site cannot call a
  plain `http://` laptop address from the browser; run Bamlak's frontend
  locally (any `localhost` port is allowed by CORS) or put an HTTPS tunnel in front.
- The existing `smart_tile.db` keeps working: the `reading` table is unchanged
  and the two new tables (`tilesetting`, `shoporder`) are added automatically.

## To confirm with Kaleab

- `relay_on` = street light?
- Does `seq` increase on failed sends too? (The simulator assumes yes.)
- Spec says `i_avg_ma` is about 0 to 50 mA, but about 2000 mJ per step over
  10 s implies more current than that. The numbers are not wrong for the demo,
  but they will not match on a bench check.

Files: `main.py` (core + tiles + control), `analytics.py` (series, report, CSV),
`shop.py` (simulated purchase), `derive.py` (calculations), `models.py`,
`database.py`, `static/dashboard.html`, `simulate_esp32.py`, `seed_demo.py`,
`test_api.py`, `API.md` (frontend reference).
