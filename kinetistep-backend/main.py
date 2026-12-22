import os
from contextlib import asynccontextmanager
from datetime import datetime, timezone
from pathlib import Path
from typing import Literal

from fastapi import Depends, FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from pydantic import BaseModel

from sqlmodel import Session, func, select

import analytics
import auth
import derive
import shop
from database import create_db_and_tables, get_session
from models import Reading, ReadingCreate, TileSetting

STATIC_DIR = Path(__file__).parent / "static"


@asynccontextmanager
async def lifespan(app: FastAPI):
    create_db_and_tables()
    yield


app = FastAPI(title="Smart Tile Backend", version="0.2.0", lifespan=lifespan)

DEFAULT_ALLOWED_ORIGINS = [
    "https://kinetistep-iot-kinetic-energy-harvester-footfall.ai.studio",
]
DEV_ORIGIN_REGEX = r"http://(localhost|127\.0\.0\.1)(:\d+)?"


def _parse_allowed_origins(raw: str | None) -> list[str]:
    if not raw:
        return list(DEFAULT_ALLOWED_ORIGINS)
    origins = [item.strip().rstrip("/") for item in raw.split(",") if item.strip()]
    return origins or list(DEFAULT_ALLOWED_ORIGINS)


IS_PRODUCTION = os.environ.get("ENVIRONMENT", "").strip().lower() == "production"
ALLOWED_ORIGINS = _parse_allowed_origins(os.environ.get("ALLOWED_ORIGINS"))
ALLOWED_ORIGIN_REGEX = None if IS_PRODUCTION else DEV_ORIGIN_REGEX

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_origin_regex=ALLOWED_ORIGIN_REGEX,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(analytics.router)
app.include_router(shop.router)
app.include_router(auth.router)


                                                                            


def _latest(session: Session, device_id: str) -> Reading | None:
    stmt = (
        select(Reading)
        .where(Reading.device_id == device_id)
        .order_by(Reading.received_at.desc(), Reading.id.desc())
        .limit(1)
    )
    return session.exec(stmt).first()


def _totals(session: Session, device_id: str) -> dict:
    """Lifetime totals. Sums the per-send deltas, so reboots never break them."""
    count, steps, mj, gaps = session.exec(
        select(
            func.count(Reading.id),
            func.coalesce(func.sum(Reading.steps_delta), 0),
            func.coalesce(func.sum(Reading.energy_mj_delta), 0.0),
            func.coalesce(func.sum(Reading.seq_gap), 0),
        ).where(Reading.device_id == device_id)
    ).one()
    reboots = session.exec(
        select(func.count(Reading.id)).where(
            Reading.device_id == device_id, Reading.reboot_detected.is_(True)
        )
    ).one()
    return {
        "reading_count": int(count),
        "steps": int(steps),
        "mj": float(mj),
        "seq_gaps": int(gaps),
        "reboots": int(reboots),
    }


def _last_step_mj(session: Session, device_id: str) -> float | None:
    """Energy per step of the most recent send that actually counted steps."""
    row = session.exec(
        select(Reading)
        .where(Reading.device_id == device_id, Reading.steps_delta > 0)
        .order_by(Reading.id.desc())
        .limit(1)
    ).first()
    return row.energy_mj_delta / row.steps_delta if row else None


def _light_mode(session: Session, device_id: str) -> str:
    setting = session.get(TileSetting, device_id)
    return setting.light_mode if setting else "auto"


                                                                           


@app.post("/api/readings", status_code=200)
def ingest_reading(
    payload: ReadingCreate,
    session: Session = Depends(get_session),
):
    prev_stmt = (
        select(Reading)
        .where(Reading.device_id == payload.device_id)
        .order_by(Reading.id.desc())
        .limit(1)
    )
    prev = session.exec(prev_stmt).first()

    reboot_detected = False
    seq_gap = 0

    if prev is not None:
                                                                                              
        is_exact_retry = (
            payload.seq == prev.seq
            and payload.uptime_s == prev.uptime_s
            and payload.steps_delta == prev.steps_delta
            and payload.energy_mj_delta == prev.energy_mj_delta
        )
        if is_exact_retry:
            return {
                "ok": True,
                "id": prev.id,
                "deduplicated": True,
                "light_mode": _light_mode(session, payload.device_id),
            }

        reboot_detected = (
            payload.uptime_s < prev.uptime_s
            or payload.steps_total < prev.steps_total
        )

        if not reboot_detected and payload.seq > prev.seq + 1:
            seq_gap = payload.seq - (prev.seq + 1)

    reading = Reading(
        device_id=payload.device_id,
        fw=payload.fw,
        seq=payload.seq,
        device_ts=payload.ts,
        uptime_s=payload.uptime_s,
        steps_total=payload.steps_total,
        steps_delta=payload.steps_delta,
        interval_s=payload.interval_s,
        vbat_v=payload.vbat_v,
        vcap_v=payload.vcap_v,
        v_bus_v=payload.v_bus_v,
        i_avg_ma=payload.i_avg_ma,
        i_peak_ma=payload.i_peak_ma,
        energy_mj_delta=payload.energy_mj_delta,
        relay_on=payload.relay_on,
        screen_on=payload.screen_on,
        rssi_dbm=payload.rssi_dbm,
        reboot_detected=reboot_detected,
        seq_gap=seq_gap,
    )

    session.add(reading)
    session.commit()
    session.refresh(reading)

                                                                                 
                                                                            
                                        
    return {
        "ok": True,
        "id": reading.id,
        "deduplicated": False,
        "reboot_detected": reboot_detected,
        "seq_gap": seq_gap,
        "light_mode": _light_mode(session, payload.device_id),
    }


                                                                          


@app.get("/api/health")
def health(session: Session = Depends(get_session)):
    tiles = session.exec(select(func.count(func.distinct(Reading.device_id)))).one()
    return {
        "ok": True,
        "service": app.title,
        "version": app.version,
        "server_time": derive.iso_z(derive.now_utc()),
        "timezone": derive.TZ_LABEL,
        "tiles": int(tiles),
    }


@app.get("/api/tiles")
def list_tiles(session: Session = Depends(get_session)):
    ids = session.exec(
        select(Reading.device_id).group_by(Reading.device_id).order_by(Reading.device_id)
    ).all()

    now = derive.now_utc()
    tiles = []
    for device_id in ids:
        latest = _latest(session, device_id)
        t = _totals(session, device_id)
        age = derive.age_seconds(latest.received_at, now)
        v = latest.v_bus_v
        tiles.append(
            {
                "device_id": device_id,
                "status": derive.tile_status(age, latest.interval_s),
                "age_s": age,
                "reading_count": t["reading_count"],
                "last_seq": latest.seq,
                "last_seen_at": derive.iso_z(latest.received_at),
                "relay_on": latest.relay_on,
                "light_on": latest.relay_on,
                "screen_on": latest.screen_on,
                "total_steps": t["steps"],
                "total_energy_mj": round(t["mj"], 2),
                "energy_mwh_total": round(derive.mj_to_mwh(t["mj"]), 4),
                "total_seq_gaps": t["seq_gaps"],
                "reboots": t["reboots"],
                "battery_v": round(v, 2),
                "battery_pct": derive.battery_pct(v),
                "battery_state": derive.battery_state(v),
                "charging": latest.i_avg_ma > derive.CHARGING_MA,
            }
        )

    return {"count": len(tiles), "tiles": tiles}


@app.get("/api/tiles/{device_id}/live")
def get_live_reading(
    device_id: str,
    session: Session = Depends(get_session),
):
    latest = _latest(session, device_id)
    if not latest:
        raise HTTPException(status_code=404, detail="No readings found for this device")
    return derive.reading_view(
        latest,
        now=derive.now_utc(),
        totals=_totals(session, device_id),
        last_step_mj=_last_step_mj(session, device_id),
        light_mode=_light_mode(session, device_id),
    )


@app.get("/api/tiles/{device_id}/log")
def get_reading_log(
    device_id: str,
    limit: int = Query(default=50, ge=1, le=500),
    session: Session = Depends(get_session),
):
    stmt = (
        select(Reading)
        .where(Reading.device_id == device_id)
        .order_by(Reading.received_at.desc(), Reading.id.desc())
        .limit(limit)
    )
    rows = session.exec(stmt).all()
    return {
        "device_id": device_id,
        "count": len(rows),
        "readings": [derive.log_row(r) for r in rows],
    }


@app.get("/api/tiles/{device_id}/summary")
def get_tile_summary(
    device_id: str,
    session: Session = Depends(get_session),
):
    t = _totals(session, device_id)
    if t["reading_count"] == 0:
        raise HTTPException(status_code=404, detail="No readings found for this device")

    total_steps, total_energy_mj = t["steps"], t["mj"]
    avg_energy_mj_per_step = (
        round(total_energy_mj / total_steps, 2) if total_steps > 0 else 0.0
    )

                                      
    midnight = derive.as_utc(derive.local_midnight_utc(derive.now_utc()))
    today_steps, today_mj = session.exec(
        select(
            func.coalesce(func.sum(Reading.steps_delta), 0),
            func.coalesce(func.sum(Reading.energy_mj_delta), 0.0),
        ).where(Reading.device_id == device_id, Reading.received_at >= midnight)
    ).one()

    return {
        "device_id": device_id,
        "reading_count": t["reading_count"],
        "total_steps": total_steps,
        "total_energy_mj": round(float(total_energy_mj), 2),
        "total_energy_mwh": round(float(total_energy_mj) / 3600.0, 4),
        "avg_energy_mj_per_step": avg_energy_mj_per_step,
        "steps_today": int(today_steps),
        "energy_today_mwh": round(float(today_mj) / 3600.0, 4),
        "reboots": t["reboots"],
        "seq_gaps": t["seq_gaps"],
        "timezone": derive.TZ_LABEL,
    }


                                                                                 


class LightModeIn(BaseModel):
    light_mode: Literal["auto", "on", "off"]


def _control_view(session: Session, device_id: str) -> dict:
    setting = session.get(TileSetting, device_id)
    return {
        "device_id": device_id,
        "light_mode": setting.light_mode if setting else "auto",
        "updated_at": derive.iso_z(setting.updated_at) if setting else None,
        "note": (
            "Stored on the server and returned to the tile in the response to "
            "POST /api/readings. The tile only obeys it if its firmware reads light_mode."
        ),
    }


@app.get("/api/tiles/{device_id}/control")
def get_control(device_id: str, session: Session = Depends(get_session)):
    return _control_view(session, device_id)


@app.put("/api/tiles/{device_id}/control")
def set_control(
    device_id: str,
    body: LightModeIn,
    session: Session = Depends(get_session),
):
    setting = session.get(TileSetting, device_id) or TileSetting(device_id=device_id)
    setting.light_mode = body.light_mode
    setting.updated_at = datetime.now(timezone.utc)
    session.add(setting)
    session.commit()
    return _control_view(session, device_id)


                                                                              


@app.get("/", include_in_schema=False)
def demo_dashboard():
    return FileResponse(STATIC_DIR / "dashboard.html")
