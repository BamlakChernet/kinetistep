"""Pure helpers: unit conversion, status labels and Addis Ababa time.

Everything the dashboard would otherwise have to calculate lives here, so the
frontend only renders what the API returns. No database access in this file.
"""

from datetime import datetime, timedelta, timezone

                                                                                 
                                                   
ADDIS = timezone(timedelta(hours=3), "EAT")
OFFSET_S = 3 * 3600
TZ_LABEL = "Africa/Addis_Ababa (UTC+3)"

                                                                                   
BATTERY_CUTOFF_V = 6.0                                    
BATTERY_RESTORE_V = 6.3                                  
BATTERY_EMPTY_V = 6.0                      
BATTERY_FULL_V = 7.2                         
CHARGING_MA = 1.0                                                  

                                                             
IDLE_INTERVAL_S = 60


def now_utc() -> datetime:
    return datetime.now(timezone.utc)


def as_utc(dt: datetime) -> datetime:
    """SQLite returns naive datetimes; everything we store is UTC."""
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)


def iso_z(dt: datetime | None) -> str | None:
    """ISO 8601 in UTC with a trailing Z, so JavaScript never guesses the zone."""
    if dt is None:
        return None
    return as_utc(dt).strftime("%Y-%m-%dT%H:%M:%SZ")


def to_local(dt: datetime) -> datetime:
    return as_utc(dt).astimezone(ADDIS)


def ts_of(dt: datetime) -> int:
    return int(as_utc(dt).timestamp())


def dt_from_ts(ts: int) -> datetime:
    return datetime.fromtimestamp(ts, timezone.utc)


def floor_ts(ts: int, step_s: int) -> int:
    """Round a unix time down to a bucket boundary on the Addis Ababa clock."""
    return ((ts + OFFSET_S) // step_s) * step_s - OFFSET_S


def local_midnight_utc(now: datetime, days_back: int = 0) -> datetime:
    local = to_local(now).replace(hour=0, minute=0, second=0, microsecond=0)
    return (local - timedelta(days=days_back)).astimezone(timezone.utc)


def age_seconds(dt: datetime, now: datetime | None = None) -> int:
    now = now or now_utc()
    return max(0, int((now - as_utc(dt)).total_seconds()))


def tile_status(age_s: int, interval_s: int) -> str:
    expected = max(interval_s, IDLE_INTERVAL_S)
    if age_s <= 2.5 * expected:
        return "online"
    if age_s <= 6 * expected:
        return "stale"
    return "offline"


def mj_to_mwh(mj: float) -> float:
    return mj / 3600.0


def battery_state(v: float) -> str:
    if v < BATTERY_CUTOFF_V:
        return "cutoff"
    if v < BATTERY_RESTORE_V:
        return "low"
    return "ok"


def battery_pct(v: float) -> int:
    pct = (v - BATTERY_EMPTY_V) / (BATTERY_FULL_V - BATTERY_EMPTY_V) * 100
    return int(round(max(0.0, min(100.0, pct))))


def uptime_text(seconds: int) -> str:
    return f"{seconds // 3600} h {seconds % 3600 // 60} min"


def _battery_note(state: str, charging: bool) -> str:
    if state == "cutoff":
        return "Low: street light cut off"
    if state == "low":
        return "Low: light stays off until 6.3 V"
    return "Charging" if charging else "Resting"


def _fmt_int(n: int) -> str:
    return f"{n:,}"


def reading_view(
    r,
    *,
    now: datetime,
    totals: dict,
    last_step_mj: float | None,
    light_mode: str,
) -> dict:
    """The /live payload: raw fields (unchanged names) plus everything derived."""
    age = age_seconds(r.received_at, now)
    mj_total = float(totals["mj"])
    steps_all = int(totals["steps"])
    charging = r.i_avg_ma > CHARGING_MA
    v = r.v_bus_v                                                       
    bstate = battery_state(v)
    mwh_total = mj_to_mwh(mj_total)

    view = r.model_dump()
    view["received_at"] = iso_z(r.received_at)
    view.update(
        {
            "device_time": iso_z(dt_from_ts(r.device_ts)) if r.device_ts else None,
            "last_seen_at": iso_z(r.received_at),
            "age_s": age,
            "status": tile_status(age, r.interval_s),
            "uptime_text": uptime_text(r.uptime_s),
                                                                            
            "steps_all_time": steps_all,
            "energy_mj_total": round(mj_total, 1),
            "energy_j_total": round(mj_total / 1000.0, 3),
            "energy_mwh_total": round(mwh_total, 4),
            "avg_mj_per_step": round(mj_total / steps_all, 1) if steps_all else None,
            "last_step_mj": round(last_step_mj, 1) if last_step_mj is not None else None,
                     
            "battery_v": round(v, 2),
            "battery_pct": battery_pct(v),
            "battery_state": bstate,
            "battery_note": _battery_note(bstate, charging),
            "charging": charging,
            "charge_ma": round(r.i_avg_ma, 2),
            "peak_ma": round(r.i_peak_ma, 1),
            "power_mw": round(v * r.i_avg_ma, 1),
                     
            "light_on": r.relay_on,
            "light_mode": light_mode,
            "reboots": int(totals["reboots"]),
            "headline": (
                f"{_fmt_int(steps_all)} steps have stored {mj_total / 1000.0:,.1f} J "
                f"({mwh_total:,.2f} mWh) in the battery, which is at {v:.2f} V"
                + (" and charging." if charging else ".")
            ),
        }
    )
    return view


def log_row(r) -> dict:
    """One row of the 'recent uploads' table: raw fields plus display-ready ones."""
    row = r.model_dump()
    row["received_at"] = iso_z(r.received_at)
    row.update(
        {
            "time_local": to_local(r.received_at).strftime("%H:%M:%S"),
            "steps": r.steps_delta,
            "battery_v": round(r.v_bus_v, 2),
            "charge_ma": round(r.i_avg_ma, 2),
            "power_mw": round(r.v_bus_v * r.i_avg_ma, 1),
            "energy_mwh": round(mj_to_mwh(r.energy_mj_delta), 4),
            "light_on": r.relay_on,
        }
    )
    return row
