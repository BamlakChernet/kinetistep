"""Pretend to be the ESP32 tile and POST readings to the backend.

  python simulate_esp32.py                       # normal, real-time pace
  python simulate_esp32.py --fast                # 10x faster, good for demos
  python simulate_esp32.py --fast --reboot-every 40 --outage-every 25

--reboot-every N : every N sends the tile "reboots" (uptime, seq and
                   steps_total restart from zero, like the real firmware).
--outage-every N : every N sends Wi-Fi "drops" for --outage-len sends. Steps
                   keep being counted and are delivered in one catch-up send,
                   and seq jumps, so the backend shows a seq_gap.

The simulator also reads light_mode from the server's reply, so the dashboard's
street-light control visibly changes relay_on.
"""

import argparse
import json
import random
import time
import urllib.error
import urllib.request

FW = "0.1.0"


def post_reading(url: str, payload: dict) -> dict | None:
    data = json.dumps(payload).encode("utf-8")
    req = urllib.request.Request(
        url,
        data=data,
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=5) as resp:
            body = json.loads(resp.read().decode("utf-8") or "{}")
            print(
                f"seq={payload['seq']:<4} steps_delta={payload['steps_delta']:<3} "
                f"relay_on={payload['relay_on']!s:<5} -> {resp.status} {body}"
            )
            return body
    except (urllib.error.URLError, TimeoutError) as exc:
        print(f"seq={payload['seq']} FAILED -> {exc}")
        return None


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--url", default="http://127.0.0.1:8000/api/readings")
    ap.add_argument("--device", default="tile-01")
    ap.add_argument("--fast", action="store_true", help="sleep 10x less between sends")
    ap.add_argument("--reboot-every", type=int, default=0, help="reboot the tile every N sends (0 = never)")
    ap.add_argument("--outage-every", type=int, default=0, help="start a Wi-Fi outage every N sends (0 = never)")
    ap.add_argument("--outage-len", type=int, default=3, help="sends lost per outage")
    args = ap.parse_args()

    seq = 1
    steps_total = 0
    start = time.monotonic()
    sends = 0
    outage_left = 0
    light_mode = "auto"
    pending_steps = 0                                      
    pending_mj = 0.0

    while True:
        sends += 1

        if args.reboot_every and sends % args.reboot_every == 0:
            print("--- tile rebooted: counters reset ---")
            seq, steps_total, start = 0, 0, time.monotonic()
            pending_steps, pending_mj = 0, 0.0                            

        if args.outage_every and sends % args.outage_every == 0 and outage_left == 0:
            outage_left = args.outage_len
            print(f"--- Wi-Fi dropped for {outage_left} sends ---")

        uptime_s = int(time.monotonic() - start)
        active = random.random() < 0.7                                          

        if active:
            interval_s = 10
            steps_delta = random.randint(1, 12)
            energy_per_step = random.uniform(1000.0, 3000.0)
            energy_mj_delta = round(steps_delta * energy_per_step, 1)
            i_avg_ma = round(random.uniform(8.0, 45.0), 2)
            i_peak_ma = round(random.uniform(90.0, 260.0), 1)
        else:
            interval_s = 60
            steps_delta = 0
            energy_mj_delta = 0.0
            i_avg_ma = round(random.uniform(0.0, 3.0), 2)
            i_peak_ma = round(random.uniform(0.0, 15.0), 1)

        steps_total += steps_delta
        pending_steps += steps_delta
        pending_mj += energy_mj_delta

        if outage_left > 0:
            outage_left -= 1
            seq += 1                                                   
        else:
            v_bus_v = round(random.uniform(6.2, 6.8), 2)
            if light_mode == "on":
                relay_on = True
            elif light_mode == "off":
                relay_on = False
            else:                                      
                relay_on = steps_delta > 0
            payload = {
                "device_id": args.device,
                "fw": FW,
                "seq": seq,
                "ts": int(time.time()),
                "uptime_s": uptime_s,
                "steps_total": steps_total,
                "steps_delta": pending_steps,
                "interval_s": interval_s,
                "vbat_v": round(v_bus_v + random.uniform(-0.1, 0.1), 2),
                "vcap_v": round(random.uniform(8.0, 14.5), 2),
                "v_bus_v": v_bus_v,
                "i_avg_ma": i_avg_ma,
                "i_peak_ma": i_peak_ma,
                "energy_mj_delta": round(pending_mj, 1),
                "relay_on": relay_on,
                "screen_on": True,
                "rssi_dbm": random.randint(-75, -45),
            }
            reply = post_reading(args.url, payload)
            if reply is not None:
                pending_steps, pending_mj = 0, 0.0
                light_mode = reply.get("light_mode", light_mode)
            seq += 1

        time.sleep(interval_s / 10 if args.fast else interval_s)


if __name__ == "__main__":
    main()
