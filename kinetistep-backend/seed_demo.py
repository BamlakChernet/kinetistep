"""Fill the database with believable history so the charts and reports are not
empty in front of the teachers. Run once, before the demo:

  python seed_demo.py --hours 48 --reset

Writes straight to smart_tile.db (stop the server first if you use --reset).
The history includes a reboot and a Wi-Fi outage so those markers show up.
Rush-hour peaks are placed at 07:00-09:00 and 16:00-19:00 Addis Ababa time.
"""

import argparse
import math
import random
from datetime import datetime, timedelta, timezone

from sqlmodel import Session, delete

import derive
from database import create_db_and_tables, engine
from models import Reading, ShopOrder, TileSetting


def busy_factor(local_hour: int) -> float:
    if 7 <= local_hour <= 9 or 16 <= local_hour <= 19:
        return 1.0
    if 10 <= local_hour <= 15:
        return 0.5
    if 6 <= local_hour <= 21:
        return 0.3
    return 0.03


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--device", default="tile-01")
    ap.add_argument("--hours", type=int, default=48)
    ap.add_argument("--reset", action="store_true", help="delete this tile's existing readings first")
    args = ap.parse_args()

    random.seed(87)
    create_db_and_tables()
    now = datetime.now(timezone.utc).replace(microsecond=0)
    t = now - timedelta(hours=args.hours)
    step = timedelta(seconds=30)
    n_total = int(args.hours * 3600 / 30)
    reboot_at, outage_at = int(n_total * 0.45), int(n_total * 0.75)
    outage_len = 40              

    with Session(engine) as s:
        if args.reset:
            s.exec(delete(Reading).where(Reading.device_id == args.device))
            s.exec(delete(ShopOrder).where(ShopOrder.device_id == args.device))
            s.exec(delete(TileSetting).where(TileSetting.device_id == args.device))
            s.commit()

        seq, steps_total, uptime0 = 1, 0, t
        pending_steps, pending_mj = 0, 0.0
        rows = 0

        for i in range(n_total):
            t += step
            local_hour = derive.to_local(t).hour
            reboot = i == reboot_at
            if reboot:
                seq, steps_total, uptime0 = 0, 0, t
                pending_steps, pending_mj = 0, 0.0

            walking = random.random() < busy_factor(local_hour)
            steps = random.randint(1, 10) if walking else 0
            mj = round(steps * random.uniform(1000.0, 3000.0), 1)
            steps_total += steps
            pending_steps += steps
            pending_mj += mj

                                                                                 
                                                          
            hour_frac = derive.to_local(t).hour + derive.to_local(t).minute / 60
            v = 6.6 + 0.35 * math.sin(2 * math.pi * (hour_frac - 11) / 24) + random.uniform(-0.01, 0.01)
            v = min(7.15, max(6.1, v))
            offline = outage_at <= i < outage_at + outage_len
            if offline:
                seq += 1
                continue

            gap = 0
            if i == outage_at + outage_len:
                gap = outage_len                                   

            s.add(
                Reading(
                    device_id=args.device,
                    fw="0.1.0",
                    seq=seq,
                    device_ts=int(t.timestamp()),
                    received_at=t,
                    uptime_s=int((t - uptime0).total_seconds()),
                    steps_total=steps_total,
                    steps_delta=pending_steps,
                    interval_s=10 if steps else 60,
                    vbat_v=round(v + random.uniform(-0.1, 0.1), 2),
                    vcap_v=round(random.uniform(8.0, 14.5) if steps else random.uniform(2.0, 4.0), 2),
                    v_bus_v=round(v, 2),
                    i_avg_ma=round(random.uniform(8.0, 45.0), 2) if steps else round(random.uniform(0.0, 3.0), 2),
                    i_peak_ma=round(random.uniform(90.0, 260.0), 1) if steps else round(random.uniform(0.0, 15.0), 1),
                    energy_mj_delta=round(pending_mj, 1),
                    relay_on=steps > 0,
                    screen_on=True,
                    rssi_dbm=random.randint(-75, -45),
                    reboot_detected=reboot,
                    seq_gap=gap,
                )
            )
            rows += 1
            pending_steps, pending_mj = 0, 0.0
            seq += 1
        s.commit()
    print(f"Seeded {rows} readings for {args.device} covering the last {args.hours} h.")


if __name__ == "__main__":
    main()
