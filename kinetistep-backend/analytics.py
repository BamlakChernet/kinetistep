"""Time series and footfall reports. All bucketing is done here, on the Addis
Ababa clock, so the dashboard just draws what it gets."""

import csv
import io
from datetime import datetime, timedelta
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Query, Response
from sqlmodel import Session, select

import derive
from database import get_session
from models import Reading

router = APIRouter(prefix="/api/tiles", tags=["analytics"])

BUCKET_SECONDS = {"5m": 300, "1h": 3600, "1d": 86400}
BUCKET_NAME = {"5m": "5-minute", "1h": "hourly", "1d": "daily"}
DEFAULT_HOURS = {"5m": 3, "1h": 24, "1d": 24 * 14}

                                                        
PERIODS = {
    "morning": range(5, 12),
    "afternoon": range(12, 16),
    "evening": range(16, 22),
    "night": [22, 23, 0, 1, 2, 3, 4],
}


def require_device(session: Session, device_id: str) -> None:
    exists = session.exec(
        select(Reading.id).where(Reading.device_id == device_id).limit(1)
    ).first()
    if exists is None:
        raise HTTPException(status_code=404, detail="No readings found for this device")


def _label(ts: int, bucket: str) -> str:
    local = datetime.fromtimestamp(ts, derive.ADDIS)
    return local.strftime("%a %d %b") if bucket == "1d" else local.strftime("%H:%M")


@router.get("/{device_id}/series")
def get_series(
    device_id: str,
    bucket: Literal["5m", "1h", "1d"] = "5m",
    hours: int | None = Query(default=None, ge=1, le=24 * 90),
    session: Session = Depends(get_session),
):
    """Fixed-length, ascending buckets ending at the current bucket.

    A bucket with no readings is a gap: values are null and gap is true. It is
    never reported as 0, because 0 would mean "the tile saw nobody".
    """
    require_device(session, device_id)

    step = BUCKET_SECONDS[bucket]
    span_s = (hours or DEFAULT_HOURS[bucket]) * 3600
    last = derive.floor_ts(int(derive.now_utc().timestamp()), step)
    n = max(1, -(-span_s // step))
    first = last - (n - 1) * step

    rows = session.exec(
        select(Reading)
        .where(
            Reading.device_id == device_id,
            Reading.received_at >= derive.as_utc(derive.dt_from_ts(first)),
        )
        .order_by(Reading.received_at)
    ).all()

    acc = [
        {"steps": 0, "mj": 0.0, "n": 0, "v": 0.0, "i": 0.0, "peak": 0.0,
         "reboot": False, "gaps": 0}
        for _ in range(n)
    ]
    for r in rows:
        idx = (derive.ts_of(r.received_at) - first) // step
        if idx < 0 or idx >= n:
            continue
        a = acc[idx]
        a["steps"] += r.steps_delta
        a["mj"] += r.energy_mj_delta
        a["n"] += 1
        a["v"] += r.v_bus_v
        a["i"] += r.i_avg_ma
        a["peak"] = max(a["peak"], r.i_peak_ma)
        a["reboot"] = a["reboot"] or r.reboot_detected
        a["gaps"] += r.seq_gap

    points = []
    for k, a in enumerate(acc):
        start = first + k * step
        has = a["n"] > 0
        points.append(
            {
                "start": derive.iso_z(derive.dt_from_ts(start)),
                "label": _label(start, bucket),
                "steps": a["steps"] if has else None,
                "energy_mwh": round(derive.mj_to_mwh(a["mj"]), 4) if has else None,
                "battery_v": round(a["v"] / a["n"], 2) if has else None,
                "charge_ma": round(a["i"] / a["n"], 2) if has else None,
                "peak_ma": round(a["peak"], 1) if has else None,
                "readings": a["n"],
                "seq_gaps": a["gaps"],
                "reboot": a["reboot"],
                "gap": not has,
            }
        )

    with_steps = [p for p in points if p["steps"]]
    peak = max(with_steps, key=lambda p: p["steps"]) if with_steps else None
    note = (
        f"{BUCKET_NAME[bucket].capitalize()} buckets. Busiest: "
        f"{peak['label']} with {peak['steps']} steps."
        if peak
        else f"{BUCKET_NAME[bucket].capitalize()} buckets. No steps counted in this period."
    )
    return {
        "device_id": device_id,
        "bucket": bucket,
        "bucket_seconds": step,
        "timezone": derive.TZ_LABEL,
        "from": points[0]["start"],
        "to": derive.iso_z(derive.dt_from_ts(last + step)),
        "count": len(points),
        "total_steps": sum(p["steps"] or 0 for p in points),
        "total_energy_mwh": round(sum(p["energy_mwh"] or 0 for p in points), 4),
        "peak": (
            {"label": peak["label"], "start": peak["start"], "steps": peak["steps"]}
            if peak
            else None
        ),
        "note": note,
        "points": points,
    }


                                                                           


def hourly_rows(session: Session, device_id: str, days: int) -> list[dict]:
    """One row per local hour from midnight (days-1) days ago up to now."""
    now = derive.now_utc()
    start_utc = derive.local_midnight_utc(now, days - 1)
    readings = session.exec(
        select(Reading)
        .where(
            Reading.device_id == device_id,
            Reading.received_at >= derive.as_utc(start_utc),
        )
        .order_by(Reading.received_at)
    ).all()

    cells: dict[tuple, dict] = {}
    for r in readings:
        local = derive.to_local(r.received_at)
        c = cells.setdefault((local.date(), local.hour), {"steps": 0, "mj": 0.0})
        c["steps"] += r.steps_delta
        c["mj"] += r.energy_mj_delta

    rows = []
    cur = derive.to_local(start_utc)
    end = derive.to_local(now)
    while cur <= end:
        c = cells.get((cur.date(), cur.hour))
        rows.append(
            {
                "date": cur.date().isoformat(),
                "hour": cur.hour,
                "steps": c["steps"] if c else None,
                "energy_mwh": round(derive.mj_to_mwh(c["mj"]), 4) if c else None,
            }
        )
        cur += timedelta(hours=1)
    return rows


def _hour_label(h: int) -> str:
    return f"{h:02d}:00-{(h + 1) % 24:02d}:00"


def build_report(rows: list[dict], days: int) -> dict:
    by_hour = [0] * 24
    by_day: dict[str, int | None] = {}
    energy_mwh = 0.0
    for r in rows:
        by_day.setdefault(r["date"], None)
        if r["steps"] is None:
            continue
        by_hour[r["hour"]] += r["steps"]
        by_day[r["date"]] = (by_day[r["date"]] or 0) + r["steps"]
        energy_mwh += r["energy_mwh"] or 0.0

    total = sum(by_hour)
    days_with_data = sum(1 for v in by_day.values() if v is not None)

    periods = {}
    for name, hours in PERIODS.items():
        s = sum(by_hour[h] for h in hours)
        periods[name] = {
            "steps": s,
            "share_pct": round(s / total * 100, 1) if total else 0.0,
        }

    peak_hour = None
    if total:
        h = max(range(24), key=lambda i: by_hour[i])
        peak_hour = {"hour": h, "label": _hour_label(h), "steps": by_hour[h]}

    busiest_day = None
    counted = {d: v for d, v in by_day.items() if v}
    if counted:
        d = max(counted, key=lambda k: counted[k])
        busiest_day = {"date": d, "steps": counted[d]}

    summary = (
        f"{total:,} steps over {days_with_data} day(s) with data. "
        + (f"Busiest hour {peak_hour['label']} ({peak_hour['steps']:,} steps). " if peak_hour else "")
        + (f"Busiest day {busiest_day['date']} ({busiest_day['steps']:,} steps)." if busiest_day else "")
    ).strip()

    return {
        "days": days,
        "timezone": derive.TZ_LABEL,
        "total_steps": total,
        "total_energy_mwh": round(energy_mwh, 4),
        "days_with_data": days_with_data,
        "daily_average_steps": round(total / days_with_data, 1) if days_with_data else None,
        "peak_hour": peak_hour,
        "busiest_day": busiest_day,
        "periods": periods,
        "hourly_profile": [
            {"hour": h, "label": _hour_label(h), "steps": by_hour[h]} for h in range(24)
        ],
        "daily": [{"date": d, "steps": v} for d, v in by_day.items()],
        "summary": summary,
    }


def report_csv(rows: list[dict], device_id: str) -> str:
    buf = io.StringIO()
    w = csv.writer(buf, lineterminator="\n")
    w.writerow(["device_id", "date_local", "hour_local", "steps", "energy_mwh"])
    for r in rows:
        w.writerow(
            [
                device_id,
                r["date"],
                f"{r['hour']:02d}",
                "" if r["steps"] is None else r["steps"],
                "" if r["energy_mwh"] is None else r["energy_mwh"],
            ]
        )
    return buf.getvalue()


@router.get("/{device_id}/report")
def get_report(
    device_id: str,
    days: int = Query(default=7, ge=1, le=90),
    session: Session = Depends(get_session),
):
    require_device(session, device_id)
    report = build_report(hourly_rows(session, device_id, days), days)
    return {"device_id": device_id, **report}


@router.get("/{device_id}/report.csv")
def get_report_csv(
    device_id: str,
    days: int = Query(default=7, ge=1, le=90),
    session: Session = Depends(get_session),
):
    require_device(session, device_id)
    body = report_csv(hourly_rows(session, device_id, days), device_id)
    return Response(
        content=body,
        media_type="text/csv",
        headers={
            "Content-Disposition": f'attachment; filename="{device_id}-footfall-{days}d.csv"'
        },
    )
