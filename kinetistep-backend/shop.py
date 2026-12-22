"""SIMULATED report purchase for the demo.

No payment gateway, no card data, no real money. "Checkout" just creates an
order row marked paid so the dashboard can show the unlock-and-download flow.

Authorization model:
  - POST /checkout  — optional auth.  An authenticated Business user's order is
                      linked to their account via buyer_id.  Unauthenticated
                      (demo/admin) checkout still works; buyer_id stays NULL.
  - GET /products   — public.
  - GET /orders     — authenticated Business users see only their own orders.
  - GET /orders/{id} and /orders/{id}/download — caller must own the order
                      (buyer_id matches) or the order must be unowned (legacy).
"""

import uuid
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from pydantic import BaseModel, Field
from sqlmodel import Session, select

import analytics
from auth import get_current_business_user
from database import get_session
from derive import iso_z
from models import BusinessUser, ShopOrder

router = APIRouter(prefix="/api/shop", tags=["simulated shop"])

DEFAULT_DEVICE_ID = "tile-01"

PRODUCTS = {
    "individual-report": {
        "id": "individual-report",
        "name": "Individual location report",
        "description": "Hourly footfall breakdown, morning vs evening split and peak activity window (last 7 days).",
        "price_etb": 450,
        "days": 7,
    },
    "historical-report": {
        "id": "historical-report",
        "name": "Historical footfall report",
        "description": "Hourly footfall for the last 30 days, exported as CSV for site planning.",
        "price_etb": 650,
        "days": 30,
    },
}

SIM_NOTE = "Simulated payment: no money moved and no card details are collected."


class CheckoutIn(BaseModel):
    product_id: Literal["individual-report", "historical-report"]
    device_id: str = Field(default=DEFAULT_DEVICE_ID, min_length=1, max_length=64)
    buyer_name: str | None = Field(default=None, max_length=80)


def _order_view(o: ShopOrder) -> dict:
    product = PRODUCTS[o.product_id]
    return {
        "order_id": o.id,
        "device_id": o.device_id,
        "product_id": o.product_id,
        "product_name": product["name"],
        "amount_etb": o.amount_etb,
        "status": o.status,
        "simulated": True,
        "created_at": iso_z(o.created_at),
        "download_url": f"/api/shop/orders/{o.id}/download",
        "note": SIM_NOTE,
                                                                
    }


def _get_optional_user(
    session: Session = Depends(get_session),
) -> BusinessUser | None:
    """Return the authenticated user if a valid token is present, else None.

    Used on endpoints where auth is optional — the endpoint works for both
    authenticated and unauthenticated callers but behaves differently.
    """
    return None                                                            


from auth import _bearer
from fastapi import Depends as _Depends
from fastapi.security import HTTPAuthorizationCredentials

def _optional_business_user(
    request: Request,
    credentials: HTTPAuthorizationCredentials | None = Depends(_bearer),
    session: Session = Depends(get_session),
) -> BusinessUser | None:
    """Resolve the authenticated BusinessUser if an Authorization header is sent.

    - No Authorization header -> return None (preserves anonymous/demo flow).
    - Explicit Authorization header with an invalid, expired, malformed, or
      unauthorized-role token -> raise 401/403 rather than silently downgrading
      to anonymous.
    """
    auth_header = request.headers.get("authorization")
    if auth_header is None:
        return None
    if credentials is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return get_current_business_user(credentials=credentials, session=session)


@router.get("/products")
def list_products():
    """Public — anyone can browse the product catalog."""
    return {"simulated": True, "currency": "ETB", "note": SIM_NOTE,
            "products": list(PRODUCTS.values())}


@router.post("/checkout")
def checkout(
    body: CheckoutIn,
    session: Session = Depends(get_session),
    caller: BusinessUser | None = Depends(_optional_business_user),
):
    """Create a simulated order.

    Accepts requests from both authenticated Business users and anonymous
    callers (Admin demo, development).  When an authenticated user checks out,
    their account is linked to the order via buyer_id so they can retrieve
    it later.
    """
    analytics.require_device(session, body.device_id)
    product = PRODUCTS[body.product_id]
    order = ShopOrder(
        id=uuid.uuid4().hex[:12],
        device_id=body.device_id,
        product_id=body.product_id,
        amount_etb=product["price_etb"],
        status="paid",
        buyer_id=caller.id if caller else None,
    )
    session.add(order)
    session.commit()
    session.refresh(order)
    return _order_view(order)


@router.get("/orders")
def list_orders(
    session: Session = Depends(get_session),
    user: BusinessUser = Depends(get_current_business_user),
):
    """Return orders belonging to the authenticated Business user only.

    Requires a valid JWT.  Returns only orders where buyer_id matches the
    caller's id.  Legacy/demo orders (buyer_id=NULL) are excluded from
    individual user views.
    """
    orders = session.exec(
        select(ShopOrder)
        .where(ShopOrder.buyer_id == user.id)
        .order_by(ShopOrder.created_at.desc())
        .limit(50)
    ).all()
    return {"simulated": True, "count": len(orders), "orders": [_order_view(o) for o in orders]}


def _require_order_access(
    order_id: str,
    session: Session,
    caller: BusinessUser | None,
) -> ShopOrder:
    """Retrieve an order and enforce ownership.

    - Orders linked to a buyer_id may only be accessed by that buyer.
    - Orders with buyer_id=NULL (legacy/demo) are accessible to any
      authenticated caller or unauthenticated request (maintains backward
      compatibility with the demo flow).
    """
    order = session.get(ShopOrder, order_id)
    if order is None:
        raise HTTPException(status_code=404, detail="Order not found")
    if order.buyer_id is not None:
        if caller is None or caller.id != order.buyer_id:
            raise HTTPException(status_code=403, detail="Access denied.")
    return order


@router.get("/orders/{order_id}")
def get_order(
    order_id: str,
    session: Session = Depends(get_session),
    caller: BusinessUser | None = Depends(_optional_business_user),
):
    order = _require_order_access(order_id, session, caller)
    return _order_view(order)


@router.get("/orders/{order_id}/download")
def download_order(
    order_id: str,
    session: Session = Depends(get_session),
    caller: BusinessUser | None = Depends(_optional_business_user),
):
    order = _require_order_access(order_id, session, caller)
    if order.status != "paid":
        raise HTTPException(status_code=402, detail="Order is not paid")
    days = PRODUCTS[order.product_id]["days"]
    rows = analytics.hourly_rows(session, order.device_id, days)
    return Response(
        content=analytics.report_csv(rows, order.device_id),
        media_type="text/csv",
        headers={
            "Content-Disposition": f'attachment; filename="{order.product_id}-{order.id}.csv"'
        },
    )
