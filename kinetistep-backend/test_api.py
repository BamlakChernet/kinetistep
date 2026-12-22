from fastapi.testclient import TestClient
from sqlmodel import Session, SQLModel, create_engine
from sqlmodel.pool import StaticPool

from database import get_session
from main import app


def make_client():
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    SQLModel.metadata.create_all(engine)

    def override_session():
        with Session(engine) as session:
            yield session

    app.dependency_overrides[get_session] = override_session
    client = TestClient(app)
    return client, engine


def sample_payload(**overrides):
    base = {
        "device_id": "tile-01",
        "fw": "0.1.0",
        "seq": 1,
        "ts": 1766092800,
        "uptime_s": 100,
        "steps_total": 10,
        "steps_delta": 10,
        "interval_s": 10,
        "vbat_v": 6.42,
        "vcap_v": 11.8,
        "v_bus_v": 6.45,
        "i_avg_ma": 12.5,
        "i_peak_ma": 180.0,
        "energy_mj_delta": 2000.0,
        "relay_on": False,
        "screen_on": True,
        "rssi_dbm": -61,
    }
    base.update(overrides)
    return base


def test_empty_device_returns_404():
    client, _ = make_client()
    assert client.get("/api/tiles/tile-99/live").status_code == 404
    assert client.get("/api/tiles/tile-99/summary").status_code == 404


def test_ingest_dedup_gap_and_reboot():
    client, _ = make_client()

                        
    r1 = client.post("/api/readings", json=sample_payload(seq=10, uptime_s=100, steps_total=5, steps_delta=5, energy_mj_delta=1000.0))
    assert r1.status_code == 200
    body1 = r1.json()
    assert body1["deduplicated"] is False
    assert body1["seq_gap"] == 0
    assert body1["reboot_detected"] is False

                                              
    r_dup = client.post("/api/readings", json=sample_payload(seq=10, uptime_s=100, steps_total=5, steps_delta=5, energy_mj_delta=1000.0))
    assert r_dup.status_code == 200
    assert r_dup.json()["deduplicated"] is True

                                                            
    r_gap = client.post("/api/readings", json=sample_payload(seq=13, uptime_s=130, steps_total=12, steps_delta=7, energy_mj_delta=1400.0))
    assert r_gap.status_code == 200
    assert r_gap.json()["seq_gap"] == 2
    assert r_gap.json()["reboot_detected"] is False

                                                
    r_boot = client.post("/api/readings", json=sample_payload(seq=1, uptime_s=10, ts=None, steps_total=2, steps_delta=2, energy_mj_delta=400.0))
    assert r_boot.status_code == 200
    assert r_boot.json()["reboot_detected"] is True
    assert r_boot.json()["seq_gap"] == 0

                                                               
    summary = client.get("/api/tiles/tile-01/summary").json()
    assert summary["reading_count"] == 3
    assert summary["total_steps"] == 14
    assert summary["total_energy_mj"] == 2800.0
    assert summary["avg_energy_mj_per_step"] == round(2800.0 / 14, 2)

def test_idle_heartbeat_avoids_division_by_zero_and_lists_tiles():
    client, _ = make_client()

    r = client.post(
        "/api/readings",
        json=sample_payload(seq=1, steps_total=0, steps_delta=0, interval_s=60, energy_mj_delta=0.0, ts=None),
    )
    assert r.status_code == 200

    summary = client.get("/api/tiles/tile-01/summary").json()
    assert summary["avg_energy_mj_per_step"] == 0.0

    tiles = client.get("/api/tiles").json()
    assert tiles["count"] == 1
    assert tiles["tiles"][0]["device_id"] == "tile-01"

    log = client.get("/api/tiles/tile-01/log?limit=10").json()
    assert log["count"] == 1
    assert log["readings"][0]["device_ts"] is None

                                                                        
                                                                            
                                                                        
from datetime import datetime, timedelta, timezone

import derive
from models import Reading


def insert_reading(engine, minutes_ago, **kw):
    """Insert a reading directly with a chosen arrival time."""
    base = dict(
        device_id="tile-01", fw="0.1.0", seq=1, device_ts=None,
        uptime_s=100, steps_total=0, steps_delta=0, interval_s=10,
        vbat_v=6.4, vcap_v=10.0, v_bus_v=6.4, i_avg_ma=10.0, i_peak_ma=100.0,
        energy_mj_delta=0.0, relay_on=False, screen_on=True, rssi_dbm=-60,
    )
    base.update(kw)
    when = datetime.now(timezone.utc) - timedelta(minutes=minutes_ago)
    with Session(engine) as s:
        s.add(Reading(received_at=when, **base))
        s.commit()


def test_health():
    client, _ = make_client()
    body = client.get("/api/health").json()
    assert body["ok"] is True
    assert body["tiles"] == 0


def test_live_has_derived_fields_and_utc_timestamps():
    client, _ = make_client()
    client.post("/api/readings", json=sample_payload(
        seq=1, steps_total=4, steps_delta=4, energy_mj_delta=8000.0,
        v_bus_v=6.5, i_avg_ma=20.0))
    live = client.get("/api/tiles/tile-01/live").json()

    assert live["received_at"].endswith("Z")
    assert live["status"] == "online"
    assert live["battery_v"] == 6.5
    assert live["battery_state"] == "ok"
    assert live["charging"] is True
    assert live["power_mw"] == 130.0                             
    assert live["steps_all_time"] == 4
    assert live["energy_mwh_total"] == round(8000.0 / 3600.0, 4)
    assert live["energy_j_total"] == 8.0
    assert live["last_step_mj"] == 2000.0
    assert live["light_mode"] == "auto"
    assert "4 steps have stored 8.0 J" in live["headline"]
                                
    assert live["steps_total"] == 4 and live["device_id"] == "tile-01"


def test_last_step_mj_is_null_when_no_steps_yet():
    client, _ = make_client()
    client.post("/api/readings", json=sample_payload(
        steps_total=0, steps_delta=0, energy_mj_delta=0.0, interval_s=60, ts=None))
    live = client.get("/api/tiles/tile-01/live").json()
    assert live["last_step_mj"] is None
    assert live["avg_mj_per_step"] is None


def test_battery_states_and_status_labels():
    assert derive.battery_state(5.9) == "cutoff"
    assert derive.battery_state(6.1) == "low"
    assert derive.battery_state(6.5) == "ok"
    assert derive.battery_pct(6.0) == 0 and derive.battery_pct(7.2) == 100
    assert derive.battery_pct(9.0) == 100
    assert derive.tile_status(30, 10) == "online"
    assert derive.tile_status(30, 60) == "online"                                 
    assert derive.tile_status(200, 10) == "stale"
    assert derive.tile_status(1000, 10) == "offline"


def test_stale_tile_is_reported_offline():
    client, engine = make_client()
    insert_reading(engine, minutes_ago=30)
    assert client.get("/api/tiles/tile-01/live").json()["status"] == "offline"
    assert client.get("/api/tiles").json()["tiles"][0]["status"] == "offline"


def test_log_rows_are_display_ready():
    client, _ = make_client()
    client.post("/api/readings", json=sample_payload(
        steps_delta=3, steps_total=3, energy_mj_delta=3600.0, v_bus_v=6.4, i_avg_ma=5.0))
    row = client.get("/api/tiles/tile-01/log").json()["readings"][0]
    assert row["steps"] == 3
    assert row["energy_mwh"] == 1.0
    assert row["battery_v"] == 6.4
    assert row["power_mw"] == 32.0
    assert len(row["time_local"]) == 8


def test_summary_has_today_and_reboot_counts():
    client, _ = make_client()
    client.post("/api/readings", json=sample_payload(seq=1, uptime_s=100, steps_total=5, steps_delta=5))
    client.post("/api/readings", json=sample_payload(seq=1, uptime_s=10, steps_total=1, steps_delta=1))
    s = client.get("/api/tiles/tile-01/summary").json()
    assert s["reboots"] == 1
    assert s["total_steps"] == 6


def test_series_buckets_sum_and_mark_gaps():
    client, engine = make_client()
    insert_reading(engine, minutes_ago=2, steps_delta=5, energy_mj_delta=10000.0, seq=1)
    insert_reading(engine, minutes_ago=1, steps_delta=3, energy_mj_delta=6000.0, seq=2)

    s = client.get("/api/tiles/tile-01/series?bucket=5m&hours=1").json()
    assert s["count"] == 12
    assert s["total_steps"] == 8
    assert abs(s["total_energy_mwh"] - round(16000.0 / 3600.0, 4)) < 0.001

    points = s["points"]
    assert len(points) == 12
    starts = [p["start"] for p in points]
    assert starts == sorted(starts)                                 

    gaps = [p for p in points if p["gap"]]
    assert len(gaps) >= 10                                                  
    for p in gaps:                                                                
        assert p["steps"] is None and p["battery_v"] is None
    assert s["peak"]["steps"] in (5, 8)
    assert "Busiest" in s["note"]


def test_series_hourly_and_daily_shapes():
    client, engine = make_client()
    insert_reading(engine, minutes_ago=1, steps_delta=2, seq=1)
    h = client.get("/api/tiles/tile-01/series?bucket=1h").json()
    assert h["count"] == 24
    d = client.get("/api/tiles/tile-01/series?bucket=1d").json()
    assert d["count"] == 14
    assert d["total_steps"] == 2


def test_series_marks_reboot_and_unknown_device_404():
    client, engine = make_client()
    insert_reading(engine, minutes_ago=1, reboot_detected=True)
    s = client.get("/api/tiles/tile-01/series?bucket=5m&hours=1").json()
    assert any(p["reboot"] for p in s["points"])
    assert client.get("/api/tiles/nope/series").status_code == 404


def test_series_rejects_bad_bucket():
    client, engine = make_client()
    insert_reading(engine, minutes_ago=1)
    assert client.get("/api/tiles/tile-01/series?bucket=7m").status_code == 422


def test_floor_ts_aligns_to_addis_midnight():
                                                                                    
    ts = int(datetime(2026, 12, 19, 12, 0, tzinfo=timezone.utc).timestamp())
    start = derive.floor_ts(ts, 86400)
    assert datetime.fromtimestamp(start, timezone.utc) == datetime(2026, 12, 18, 21, 0, tzinfo=timezone.utc)


def test_report_and_csv():
    client, engine = make_client()
    insert_reading(engine, minutes_ago=2, steps_delta=6, energy_mj_delta=7200.0, seq=1)
    r = client.get("/api/tiles/tile-01/report?days=1").json()
    assert r["total_steps"] == 6
    assert r["peak_hour"]["steps"] == 6
    assert sum(p["share_pct"] for p in r["periods"].values()) == 100.0
    assert len(r["hourly_profile"]) == 24
    assert r["daily_average_steps"] == 6.0

    csv_resp = client.get("/api/tiles/tile-01/report.csv?days=1")
    assert csv_resp.status_code == 200
    assert csv_resp.headers["content-type"].startswith("text/csv")
    lines = csv_resp.text.strip().splitlines()
    assert lines[0] == "device_id,date_local,hour_local,steps,energy_mwh"
    assert any(",6," in ln for ln in lines[1:])


def test_light_control_roundtrip_and_ingest_response():
    client, _ = make_client()
    assert client.get("/api/tiles/tile-01/control").json()["light_mode"] == "auto"

    r = client.put("/api/tiles/tile-01/control", json={"light_mode": "off"})
    assert r.status_code == 200 and r.json()["light_mode"] == "off"
    assert client.put("/api/tiles/tile-01/control", json={"light_mode": "disco"}).status_code == 422

    ingest = client.post("/api/readings", json=sample_payload()).json()
    assert ingest["light_mode"] == "off"                                         
    assert client.get("/api/tiles/tile-01/live").json()["light_mode"] == "off"
    dup = client.post("/api/readings", json=sample_payload()).json()
    assert dup["deduplicated"] is True and dup["light_mode"] == "off"


def test_simulated_shop_flow():
    client, _ = make_client()
    prods = client.get("/api/shop/products").json()
    assert prods["simulated"] is True and len(prods["products"]) == 2

                                                             
    assert client.post("/api/shop/checkout", json={"product_id": "individual-report"}).status_code == 404

    client.post("/api/readings", json=sample_payload(steps_delta=4, steps_total=4))
    order = client.post("/api/shop/checkout", json={"product_id": "individual-report"}).json()
    assert order["status"] == "paid" and order["simulated"] is True
    assert order["amount_etb"] == 450

    assert client.get(f"/api/shop/orders/{order['order_id']}").json()["order_id"] == order["order_id"]
    dl = client.get(order["download_url"])
    assert dl.status_code == 200 and dl.text.startswith("device_id,date_local")
                                                                        
                                                                                        
    assert client.get("/api/shop/orders/missing").status_code == 404
    assert client.post("/api/shop/checkout", json={"product_id": "bogus"}).status_code == 422


                                                                        
                                                
                                                                        


def test_signup_success():
    client, _ = make_client()
    r = client.post("/api/auth/signup", json={
        "name": "Dawit Bekele",
        "phone": "+251911100001",
        "password": "securepass123",
    })
    assert r.status_code == 201
    body = r.json()
    assert "token" in body
    assert body["user"]["phone"] == "+251911100001"
    assert body["user"]["role"] == "business"
    assert "hashed_password" not in body["user"]
    assert "password" not in body["user"]


def test_signup_duplicate_phone():
    client, _ = make_client()
    payload = {"name": "Dawit Bekele", "phone": "+251911100001", "password": "pass123"}
    assert client.post("/api/auth/signup", json=payload).status_code == 201
    r2 = client.post("/api/auth/signup", json=payload)
    assert r2.status_code == 409
    assert "already exists" in r2.json()["detail"].lower()


def test_signup_invalid_phone():
    client, _ = make_client()
    r = client.post("/api/auth/signup", json={
        "name": "Test",
        "phone": "not-a-phone",
        "password": "pass123",
    })
    assert r.status_code == 422


def test_signup_short_password():
    client, _ = make_client()
    r = client.post("/api/auth/signup", json={
        "name": "Test",
        "phone": "+251911100002",
        "password": "123",                     
    })
    assert r.status_code == 422


def test_signup_role_cannot_be_set_by_caller():
    """Role must always be 'business' regardless of what the caller sends."""
    client, _ = make_client()
                                                                    
    r = client.post("/api/auth/signup", json={
        "name": "Hacker",
        "phone": "+251911100099",
        "password": "securepass123",
        "role": "admin",                                
    })
    assert r.status_code == 201
    assert r.json()["user"]["role"] == "business"


def test_login_success():
    client, _ = make_client()
    client.post("/api/auth/signup", json={
        "name": "Dawit Bekele",
        "phone": "+251911100001",
        "password": "securepass123",
    })
    r = client.post("/api/auth/login", json={
        "phone": "+251911100001",
        "password": "securepass123",
    })
    assert r.status_code == 200
    body = r.json()
    assert "token" in body
    assert body["user"]["phone"] == "+251911100001"
    assert "hashed_password" not in body["user"]


def test_login_wrong_password():
    client, _ = make_client()
    client.post("/api/auth/signup", json={
        "name": "Dawit Bekele",
        "phone": "+251911100001",
        "password": "securepass123",
    })
    r = client.post("/api/auth/login", json={
        "phone": "+251911100001",
        "password": "wrongpassword",
    })
    assert r.status_code == 401


def test_login_unknown_phone():
    client, _ = make_client()
    r = client.post("/api/auth/login", json={
        "phone": "+251911999999",
        "password": "anypassword",
    })
    assert r.status_code == 401


def test_login_and_wrong_phone_return_same_status():
    """Wrong password and unknown phone must both return 401 to prevent enumeration."""
    client, _ = make_client()
    client.post("/api/auth/signup", json={
        "name": "Dawit", "phone": "+251911100001", "password": "securepass123",
    })
    r_wrong_pass = client.post("/api/auth/login", json={
        "phone": "+251911100001", "password": "wrong",
    })
    r_no_user = client.post("/api/auth/login", json={
        "phone": "+251919999999", "password": "wrong",
    })
    assert r_wrong_pass.status_code == r_no_user.status_code == 401


def test_me_with_valid_token():
    client, _ = make_client()
    signup = client.post("/api/auth/signup", json={
        "name": "Dawit Bekele",
        "phone": "+251911100001",
        "password": "securepass123",
    })
    token = signup.json()["token"]
    r = client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert r.status_code == 200
    assert r.json()["phone"] == "+251911100001"


def test_me_without_token():
    client, _ = make_client()
    r = client.get("/api/auth/me")
    assert r.status_code == 401


def test_me_with_invalid_token():
    client, _ = make_client()
    r = client.get("/api/auth/me", headers={"Authorization": "Bearer notavalidtoken"})
    assert r.status_code == 401


def test_me_with_tampered_role():
    """A token claiming role='admin' must be rejected by /me (business only)."""
    import os
    from datetime import datetime, timedelta, timezone
    from jose import jwt as _jwt

    secret = os.environ.get("JWT_SECRET", "dev-only-insecure-secret-change-before-production")
    bad_token = _jwt.encode(
        {"sub": "1", "phone": "+251911100001", "role": "admin",
         "exp": datetime.now(timezone.utc) + timedelta(hours=1)},
        secret, algorithm="HS256",
    )
    client, _ = make_client()
    r = client.get("/api/auth/me", headers={"Authorization": f"Bearer {bad_token}"})
    assert r.status_code == 403


def test_existing_tile_endpoints_still_work_after_auth():
    """Tile, analytics, and shop endpoints must remain public — no token required."""
    client, _ = make_client()
                             
    assert client.get("/api/health").status_code == 200
                                                   
    assert client.get("/api/tiles").status_code == 200
                              
    assert client.get("/api/shop/products").status_code == 200
                                                                           


def test_existing_tests_still_pass_with_auth_module():
    """Smoke-test that the auth router registration does not break existing routes."""
    client, _ = make_client()
    r = client.post("/api/readings", json=sample_payload())
    assert r.status_code == 200
    assert client.get("/api/tiles/tile-01/live").status_code == 200
    assert client.get("/api/tiles/tile-01/summary").status_code == 200


                                                                        
                                 
                                                                        


def _signup_and_login(client, phone="+251911200001", password="securepass"):
    """Helper: create a Business user and return their token."""
    client.post("/api/auth/signup", json={"name": "Test User", "phone": phone, "password": password})
    r = client.post("/api/auth/login", json={"phone": phone, "password": password})
    return r.json()["token"]


                                 


def test_decode_token_error_does_not_leak_jose_internals():
    """The 401 detail must be a fixed string, not a python-jose exception dump."""
    client, _ = make_client()
    r = client.get("/api/auth/me", headers={"Authorization": "Bearer bad.token.here"})
    assert r.status_code == 401
    detail = r.json()["detail"]
    assert "JWTError" not in detail
    assert "jose" not in detail.lower()
    assert detail == "Invalid or expired token."


                         


def test_authenticated_checkout_links_buyer_id():
    """An order placed by an authenticated user must have that user's buyer_id."""
    client, engine = make_client()
                                                      
    client.post("/api/readings", json=sample_payload(steps_delta=1, steps_total=1))
    token = _signup_and_login(client)
    r = client.post(
        "/api/shop/checkout",
        json={"product_id": "individual-report"},
        headers={"Authorization": f"Bearer {token}"},
    )
    assert r.status_code == 200
    order = r.json()
                                                                           
    from sqlmodel import Session
    with Session(engine) as s:
        from models import ShopOrder
        db_order = s.get(ShopOrder, order["order_id"])
        assert db_order is not None
        assert db_order.buyer_id is not None


def test_anonymous_checkout_leaves_buyer_id_null():
    """A checkout without a token (demo/admin) must have buyer_id=NULL."""
    client, engine = make_client()
    client.post("/api/readings", json=sample_payload(steps_delta=1, steps_total=1))
    r = client.post("/api/shop/checkout", json={"product_id": "individual-report"})
    assert r.status_code == 200
    from sqlmodel import Session
    with Session(engine) as s:
        from models import ShopOrder
        db_order = s.get(ShopOrder, r.json()["order_id"])
        assert db_order.buyer_id is None


def test_orders_list_requires_auth():
    """GET /api/shop/orders must return 401 without a token."""
    client, _ = make_client()
    r = client.get("/api/shop/orders")
    assert r.status_code == 401


def test_orders_list_returns_only_caller_orders():
    """A Business user must see only their own orders, not another user's."""
    client, engine = make_client()
    client.post("/api/readings", json=sample_payload(steps_delta=1, steps_total=1))

    token_a = _signup_and_login(client, phone="+251911200001")
    token_b = _signup_and_login(client, phone="+251911200002", password="pass1234")

                            
    client.post(
        "/api/shop/checkout",
        json={"product_id": "individual-report"},
        headers={"Authorization": f"Bearer {token_a}"},
    )
                            
    client.post(
        "/api/shop/checkout",
        json={"product_id": "historical-report"},
        headers={"Authorization": f"Bearer {token_b}"},
    )

                                      
    orders_a = client.get("/api/shop/orders", headers={"Authorization": f"Bearer {token_a}"}).json()
    assert orders_a["count"] == 1
    assert orders_a["orders"][0]["product_id"] == "individual-report"

                                      
    orders_b = client.get("/api/shop/orders", headers={"Authorization": f"Bearer {token_b}"}).json()
    assert orders_b["count"] == 1
    assert orders_b["orders"][0]["product_id"] == "historical-report"


def test_order_detail_access_denied_for_other_user():
    """A Business user must not access another user's linked order."""
    client, _ = make_client()
    client.post("/api/readings", json=sample_payload(steps_delta=1, steps_total=1))

    token_a = _signup_and_login(client, phone="+251911200001")
    token_b = _signup_and_login(client, phone="+251911200002", password="pass1234")

                             
    order = client.post(
        "/api/shop/checkout",
        json={"product_id": "individual-report"},
        headers={"Authorization": f"Bearer {token_a}"},
    ).json()
    order_id = order["order_id"]

                                     
    r = client.get(f"/api/shop/orders/{order_id}", headers={"Authorization": f"Bearer {token_b}"})
    assert r.status_code == 403


def test_order_download_access_denied_for_other_user():
    """A Business user must not download another user's linked order."""
    client, _ = make_client()
    client.post("/api/readings", json=sample_payload(steps_delta=1, steps_total=1))

    token_a = _signup_and_login(client, phone="+251911200001")
    token_b = _signup_and_login(client, phone="+251911200002", password="pass1234")

    order = client.post(
        "/api/shop/checkout",
        json={"product_id": "individual-report"},
        headers={"Authorization": f"Bearer {token_a}"},
    ).json()
    order_id = order["order_id"]

    r = client.get(
        f"/api/shop/orders/{order_id}/download",
        headers={"Authorization": f"Bearer {token_b}"},
    )
    assert r.status_code == 403


def test_unowned_order_accessible_without_token():
    """A legacy (buyer_id=NULL) order must remain accessible without a token
    to maintain backward compatibility with the Admin demo flow."""
    client, _ = make_client()
    client.post("/api/readings", json=sample_payload(steps_delta=1, steps_total=1))
                                   
    order = client.post("/api/shop/checkout", json={"product_id": "individual-report"}).json()
    order_id = order["order_id"]

                                     
    assert client.get(f"/api/shop/orders/{order_id}").status_code == 200
                             
    assert client.get(f"/api/shop/orders/{order_id}/download").status_code == 200


def test_unowned_order_accessible_by_any_authenticated_user():
    """A legacy (buyer_id=NULL) order must also be accessible to any
    authenticated Business user (e.g. Admin-side demo retrieval)."""
    client, _ = make_client()
    client.post("/api/readings", json=sample_payload(steps_delta=1, steps_total=1))
    order = client.post("/api/shop/checkout", json={"product_id": "individual-report"}).json()
    order_id = order["order_id"]

    token = _signup_and_login(client, phone="+251911200001")
    r = client.get(f"/api/shop/orders/{order_id}", headers={"Authorization": f"Bearer {token}"})
    assert r.status_code == 200


                                        


def test_tile_endpoints_remain_public_after_audit():
    """All tile and analytics endpoints must still work without a token."""
    client, _ = make_client()
    client.post("/api/readings", json=sample_payload())
    assert client.get("/api/health").status_code == 200
    assert client.get("/api/tiles").status_code == 200
    assert client.get("/api/tiles/tile-01/live").status_code == 200
    assert client.get("/api/tiles/tile-01/summary").status_code == 200
    assert client.get("/api/tiles/tile-01/log").status_code == 200
    assert client.get("/api/tiles/tile-01/control").status_code == 200
    assert client.put(
        "/api/tiles/tile-01/control", json={"light_mode": "auto"}
    ).status_code == 200
    assert client.get("/api/tiles/tile-01/series?bucket=5m&hours=1").status_code == 200
    assert client.get("/api/tiles/tile-01/report?days=1").status_code == 200
    assert client.get("/api/shop/products").status_code == 200


                                  


def test_signup_and_login_still_work():
    client, _ = make_client()
    s = client.post("/api/auth/signup", json={
        "name": "Dawit", "phone": "+251911200001", "password": "pass123",
    })
    assert s.status_code == 201
    assert "token" in s.json()

    l = client.post("/api/auth/login", json={"phone": "+251911200001", "password": "pass123"})
    assert l.status_code == 200
    assert "token" in l.json()


# =====================================================================
# Phase 2: Authentication & Security Fixes
# =====================================================================


def _sign_custom_token(payload: dict, secret: str | None = None) -> str:
    import auth
    from jose import jwt as _jwt

    return _jwt.encode(payload, secret or auth.JWT_SECRET, algorithm=auth.JWT_ALGORITHM)


def test_password_exact_72_utf8_bytes_allowed():
    client, _ = make_client()
    pw = "a" * 72
    s = client.post("/api/auth/signup", json={
        "name": "Exact Limit", "phone": "+251911300001", "password": pw,
    })
    assert s.status_code == 201
    l = client.post("/api/auth/login", json={"phone": "+251911300001", "password": pw})
    assert l.status_code == 200


def test_password_over_72_ascii_bytes_rejected_422():
    client, _ = make_client()
    pw = "a" * 73
    s = client.post("/api/auth/signup", json={
        "name": "Too Long", "phone": "+251911300002", "password": pw,
    })
    assert s.status_code == 422
    assert "72" in str(s.json()["detail"])

    l = client.post("/api/auth/login", json={"phone": "+251911300002", "password": pw})
    assert l.status_code == 422
    assert "72" in str(l.json()["detail"])


def test_password_multibyte_unicode_over_72_bytes_rejected_422():
    client, _ = make_client()
    # 19 emojis * 4 UTF-8 bytes = 76 bytes, even though len(pw) == 19 < 72
    pw_emoji = "🔑" * 19
    assert len(pw_emoji) == 19 and len(pw_emoji.encode("utf-8")) == 76
    s = client.post("/api/auth/signup", json={
        "name": "Unicode Pw", "phone": "+251911300003", "password": pw_emoji,
    })
    assert s.status_code == 422
    assert "72" in str(s.json()["detail"])

    l = client.post("/api/auth/login", json={"phone": "+251911300003", "password": pw_emoji})
    assert l.status_code == 422

    # 18 emojis * 4 UTF-8 bytes = 72 bytes -> allowed
    pw_ok = "🔑" * 18
    assert len(pw_ok.encode("utf-8")) == 72
    s_ok = client.post("/api/auth/signup", json={
        "name": "Unicode Ok", "phone": "+251911300004", "password": pw_ok,
    })
    assert s_ok.status_code == 201
    l_ok = client.post("/api/auth/login", json={"phone": "+251911300004", "password": pw_ok})
    assert l_ok.status_code == 200


def test_me_jwt_edge_cases():
    client, engine = make_client()
    exp_future = datetime.now(timezone.utc) + timedelta(hours=1)
    exp_past = datetime.now(timezone.utc) - timedelta(minutes=5)

    # Invalid signature
    wrong_sig = _sign_custom_token(
        {"sub": "1", "role": "business", "exp": exp_future},
        secret="completely-different-wrong-signing-secret",
    )
    assert client.get("/api/auth/me", headers={"Authorization": f"Bearer {wrong_sig}"}).status_code == 401

    # Expired token
    expired = _sign_custom_token({"sub": "1", "role": "business", "exp": exp_past})
    r_exp = client.get("/api/auth/me", headers={"Authorization": f"Bearer {expired}"})
    assert r_exp.status_code == 401
    assert r_exp.json()["detail"] == "Invalid or expired token."

    # Missing sub
    missing_sub = _sign_custom_token({"role": "business", "exp": exp_future})
    r_ms = client.get("/api/auth/me", headers={"Authorization": f"Bearer {missing_sub}"})
    assert r_ms.status_code == 401
    assert r_ms.json()["detail"] == "Invalid or expired token."

    # Non-numeric / malformed sub values
    for bad_sub in ["abc", "1.5", "", " 1 ", "-1", "0", True, ["1"], {"id": 1}]:
        tok = _sign_custom_token({"sub": bad_sub, "role": "business", "exp": exp_future})
        r = client.get("/api/auth/me", headers={"Authorization": f"Bearer {tok}"})
        assert r.status_code == 401, f"Expected 401 for sub={bad_sub!r}, got {r.status_code}"

    # Valid token for deleted user
    signup = client.post("/api/auth/signup", json={
        "name": "Temp User", "phone": "+251911300010", "password": "securepass123",
    })
    tok_deleted = signup.json()["token"]
    uid = signup.json()["user"]["id"]
    from models import BusinessUser
    with Session(engine) as s:
        user = s.get(BusinessUser, uid)
        s.delete(user)
        s.commit()
    r_del = client.get("/api/auth/me", headers={"Authorization": f"Bearer {tok_deleted}"})
    assert r_del.status_code == 401
    assert r_del.json()["detail"] == "User not found."


def test_checkout_rejects_explicit_invalid_tokens_and_preserves_anonymous():
    client, engine = make_client()
    client.post("/api/readings", json=sample_payload(steps_delta=2, steps_total=2))
    exp_future = datetime.now(timezone.utc) + timedelta(hours=1)
    exp_past = datetime.now(timezone.utc) - timedelta(minutes=5)

    # No Authorization header -> anonymous allowed, buyer_id is NULL
    r_anon = client.post("/api/shop/checkout", json={"product_id": "individual-report"})
    assert r_anon.status_code == 200
    anon_id = r_anon.json()["order_id"]

    # Invalid / expired / malformed tokens -> 401 (never downgraded to anonymous)
    expired = _sign_custom_token({"sub": "1", "role": "business", "exp": exp_past})
    missing_sub = _sign_custom_token({"role": "business", "exp": exp_future})
    bad_sub = _sign_custom_token({"sub": "not-an-int", "role": "business", "exp": exp_future})
    admin_tok = _sign_custom_token({"sub": "1", "role": "admin", "exp": exp_future})

    for hdr in [
        {"Authorization": "Bearer not-a-jwt"},
        {"Authorization": f"Bearer {expired}"},
        {"Authorization": f"Bearer {missing_sub}"},
        {"Authorization": f"Bearer {bad_sub}"},
        {"Authorization": "Bearer "},
        {"Authorization": "Basic abcdef"},
    ]:
        r = client.post("/api/shop/checkout", json={"product_id": "individual-report"}, headers=hdr)
        assert r.status_code == 401, f"Expected 401 for {hdr}, got {r.status_code}"
        assert client.get(f"/api/shop/orders/{anon_id}", headers=hdr).status_code == 401
        assert client.get(f"/api/shop/orders/{anon_id}/download", headers=hdr).status_code == 401

    # Valid token with wrong role -> 403
    r_admin = client.post(
        "/api/shop/checkout",
        json={"product_id": "individual-report"},
        headers={"Authorization": f"Bearer {admin_tok}"},
    )
    assert r_admin.status_code == 403
    assert client.get(
        f"/api/shop/orders/{anon_id}",
        headers={"Authorization": f"Bearer {admin_tok}"},
    ).status_code == 403

    # Verify legacy/anonymous order still accessible without auth
    assert client.get(f"/api/shop/orders/{anon_id}").status_code == 200
    assert client.get(f"/api/shop/orders/{anon_id}/download").status_code == 200

    # Verify valid Business JWT checkout still links buyer_id correctly
    token = _signup_and_login(client, phone="+251911300020", password="validpassword")
    r_ok = client.post(
        "/api/shop/checkout",
        json={"product_id": "individual-report"},
        headers={"Authorization": f"Bearer {token}"},
    )
    assert r_ok.status_code == 200
    from models import ShopOrder
    with Session(engine) as s:
        assert s.get(ShopOrder, r_ok.json()["order_id"]).buyer_id is not None
        assert s.get(ShopOrder, anon_id).buyer_id is None


def test_name_and_phone_normalization():
    client, _ = make_client()

    # Whitespace-only name rejected
    r_blank = client.post("/api/auth/signup", json={
        "name": "   ", "phone": "+251911400001", "password": "securepass123",
    })
    assert r_blank.status_code == 422

    # Signup with padded local Ethiopian phone -> normalized to +2519...
    r_su = client.post("/api/auth/signup", json={
        "name": "  Abebe  ", "phone": " 0911400002 ", "password": "securepass123",
    })
    assert r_su.status_code == 201
    assert r_su.json()["user"]["name"] == "Abebe"
    assert r_su.json()["user"]["phone"] == "+251911400002"

    # Duplicate in +251 format rejected with 409
    r_dup = client.post("/api/auth/signup", json={
        "name": "Duplicate", "phone": "+251911400002", "password": "securepass123",
    })
    assert r_dup.status_code == 409

    # Login works with padded local AND canonical +251 formats
    assert client.post("/api/auth/login", json={
        "phone": " 0911400002 ", "password": "securepass123",
    }).status_code == 200
    assert client.post("/api/auth/login", json={
        "phone": " +251911400002 ", "password": "securepass123",
    }).status_code == 200
    assert client.post("/api/auth/login", json={
        "phone": "+251911400002", "password": "securepass123",
    }).status_code == 200

    # Ethiopian 07... format also canonicalizes cleanly
    r_07 = client.post("/api/auth/signup", json={
        "name": "Safaricom User", "phone": "0711400003", "password": "securepass123",
    })
    assert r_07.status_code == 201
    assert r_07.json()["user"]["phone"] == "+251711400003"
    assert client.post("/api/auth/signup", json={
        "name": "Dup 07", "phone": "+251711400003", "password": "securepass123",
    }).status_code == 409



