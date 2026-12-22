from datetime import datetime, timezone
from pydantic import BaseModel, Field
from sqlmodel import SQLModel, Field as SQLField


class ReadingCreate(BaseModel):
    device_id: str = Field(min_length=1, max_length=64)
    fw: str | None = None
    seq: int = Field(ge=0)
    ts: int | None = None                                            
    uptime_s: int = Field(ge=0)

    steps_total: int = Field(ge=0)
    steps_delta: int = Field(ge=0)
    interval_s: int = Field(gt=0)

    vbat_v: float
    vcap_v: float
    v_bus_v: float
    i_avg_ma: float
    i_peak_ma: float
    energy_mj_delta: float = Field(ge=0)

    relay_on: bool = False
    screen_on: bool = False
    rssi_dbm: int | None = None


class Reading(SQLModel, table=True):
    id: int | None = SQLField(default=None, primary_key=True)
    device_id: str = SQLField(index=True)
    fw: str | None = None
    seq: int = SQLField(index=True)

    device_ts: int | None = None
    received_at: datetime = SQLField(
        default_factory=lambda: datetime.now(timezone.utc),
        index=True,
    )
    uptime_s: int

    steps_total: int
    steps_delta: int
    interval_s: int

    vbat_v: float
    vcap_v: float
    v_bus_v: float
    i_avg_ma: float
    i_peak_ma: float
    energy_mj_delta: float

    relay_on: bool
    screen_on: bool
    rssi_dbm: int | None = None

    reboot_detected: bool = SQLField(default=False)
    seq_gap: int = SQLField(default=0)


                                                                         
                                                                           


class TileSetting(SQLModel, table=True):
    """Street-light mode requested from the dashboard (auto / on / off)."""

    device_id: str = SQLField(primary_key=True)
    light_mode: str = "auto"
    updated_at: datetime = SQLField(default_factory=lambda: datetime.now(timezone.utc))


class ShopOrder(SQLModel, table=True):
    """SIMULATED purchase of a report. No money, no card data.

    buyer_id links the order to the BusinessUser who placed it.
    NULL means a legacy order placed before auth was introduced, or a
    demo/anonymous checkout. All queries for a specific user filter by
    buyer_id; the global admin view still returns all orders.
    """

    id: str = SQLField(primary_key=True)
    device_id: str
    product_id: str
    amount_etb: int
    status: str = "paid"
    buyer_id: int | None = SQLField(default=None, foreign_key="businessuser.id", index=True)                         
    created_at: datetime = SQLField(default_factory=lambda: datetime.now(timezone.utc))


class BusinessUser(SQLModel, table=True):
    """Registered Business Client account.

    Passwords are stored as bcrypt hashes — never plain text.
    Role is always 'business'; it is assigned server-side and never
    accepted from the request body.
    """

    id: int | None = SQLField(default=None, primary_key=True)
    name: str = SQLField(index=False)
    phone: str = SQLField(unique=True, index=True)                                 
    hashed_password: str
    role: str = SQLField(default="business")
    created_at: datetime = SQLField(
        default_factory=lambda: datetime.now(timezone.utc)
    )
