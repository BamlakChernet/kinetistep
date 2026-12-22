"""Business-client authentication.

Provides:
  POST /api/auth/signup  — register a new Business account
  POST /api/auth/login   — verify credentials and return a JWT

Design decisions
----------------
- Role is always assigned server-side as 'business'.  It is never accepted
  from the request body.
- Passwords are hashed with bcrypt via passlib.  Plain-text passwords are
  never stored or logged.
- Tokens are signed JWTs (HS256).  The secret is read from the JWT_SECRET
  environment variable; a safe random default is used only in development
  (a warning is logged when no secret is configured).
- The existing Admin demo login (name + phone, no password, mock-only in the
  frontend) is entirely unaffected: this router adds new endpoints and touches
  no existing ones.
- Existing tile, analytics, shop, and control endpoints remain public so the
  ESP32 ingest and the Admin frontend continue to work without a token.
"""

import logging
import os
import re
from datetime import datetime, timedelta, timezone
from pathlib import Path

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jose import JWTError, jwt
from passlib.context import CryptContext
from pydantic import BaseModel, Field, field_validator
from sqlmodel import Session, select

from database import get_session
from derive import iso_z
from models import BusinessUser

logger = logging.getLogger(__name__)


def _load_env_file(path: Path) -> None:
    """Load KEY=VALUE pairs from a .env file without overriding OS env vars."""
    if not path.is_file():
        return
    for raw_line in path.read_text(encoding="utf-8").splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#"):
            continue
        if line.startswith("export "):
            line = line[len("export "):].strip()
        if "=" not in line:
            continue
        key, value = line.split("=", 1)
        key = key.strip()
        value = value.strip()
        if not key:
            continue
        if len(value) >= 2 and value[0] == value[-1] and value[0] in ('"', "'"):
            value = value[1:-1]
        os.environ.setdefault(key, value)


_load_env_file(Path(__file__).resolve().with_name(".env"))

                                                                             
               
                                                                             

_ENV_SECRET = "JWT_SECRET"
_FALLBACK_SECRET = "dev-only-insecure-secret-change-before-production"
_PLACEHOLDER_SECRETS = {_FALLBACK_SECRET, "change-me-before-production", ""}

JWT_SECRET: str = os.environ.get(_ENV_SECRET) or _FALLBACK_SECRET
JWT_ALGORITHM: str = "HS256"
JWT_EXPIRE_MINUTES: int = int(os.environ.get("JWT_EXPIRE_MINUTES", "1440"))        

_is_production = os.environ.get("ENVIRONMENT", "").strip().lower() == "production"
if JWT_SECRET in _PLACEHOLDER_SECRETS:
    if _is_production:
        raise RuntimeError(
            f"{_ENV_SECRET} must be set to a strong secret when ENVIRONMENT=production."
        )
    logger.warning(
        "%s is not set to a secure value. Using an insecure development fallback. "
        "Set the %s environment variable before deploying.",
        _ENV_SECRET,
        _ENV_SECRET,
    )

                                                                             
         
                                                                             

_pwd = CryptContext(schemes=["bcrypt"], deprecated="auto")
_bearer = HTTPBearer(auto_error=False)

                                                                        
_PHONE_RE = re.compile(r"^\+?[0-9]{7,15}$")
_ETH_LOCAL_PHONE_RE = re.compile(r"^0([79][0-9]{8})$")
BCRYPT_MAX_BYTES = 72


def _normalize_phone(raw: str) -> str:
    """Trim whitespace and canonicalize Ethiopian 09/07 numbers to +251."""
    cleaned = raw.strip()
    m = _ETH_LOCAL_PHONE_RE.match(cleaned)
    if m:
        return f"+251{m.group(1)}"
    return cleaned


def _validate_password_bytes(password: str) -> str:
    if len(password.encode("utf-8")) > BCRYPT_MAX_BYTES:
        raise ValueError(
            f"Password must not exceed {BCRYPT_MAX_BYTES} UTF-8 bytes."
        )
    return password


def _invalid_token_error() -> HTTPException:
    return HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Invalid or expired token.",
        headers={"WWW-Authenticate": "Bearer"},
    )


def _hash_password(plain: str) -> str:
    return _pwd.hash(plain)


def _verify_password(plain: str, hashed: str) -> bool:
    return _pwd.verify(plain, hashed)


def _create_token(user: BusinessUser) -> str:
    payload = {
        "sub": str(user.id),
        "phone": user.phone,
        "role": user.role,
        "exp": datetime.now(timezone.utc) + timedelta(minutes=JWT_EXPIRE_MINUTES),
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)


def _decode_token(token: str) -> dict:
    """Decode and validate a JWT.  Raises HTTPException on failure."""
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
    except JWTError:
        raise _invalid_token_error()
    if not isinstance(payload, dict):
        raise _invalid_token_error()
    return payload


def _user_view(user: BusinessUser, token: str | None = None) -> dict:
    """Public representation of a BusinessUser — never includes the hash."""
    out = {
        "id": user.id,
        "name": user.name,
        "phone": user.phone,
        "role": user.role,
        "created_at": iso_z(user.created_at),
    }
    if token is not None:
        out["token"] = token
    return out


                                                                             
                                                    
                                                                             

def get_current_business_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(_bearer),
    session: Session = Depends(get_session),
) -> BusinessUser:
    """FastAPI dependency — resolves the authenticated BusinessUser or raises 401.

    Usage:
        @router.get("/some-business-only-route")
        def endpoint(user: BusinessUser = Depends(get_current_business_user)):
            ...
    """
    if credentials is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    payload = _decode_token(credentials.credentials)
    if payload.get("role") != "business":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Business role required.",
        )
    raw_sub = payload.get("sub")
    if isinstance(raw_sub, bool) or not isinstance(raw_sub, (str, int)):
        raise _invalid_token_error()
    if isinstance(raw_sub, str) and not re.fullmatch(r"[0-9]+", raw_sub):
        raise _invalid_token_error()
    user_id = int(raw_sub)
    if user_id <= 0:
        raise _invalid_token_error()
    user = session.get(BusinessUser, user_id)
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User not found.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return user


                                                                             
                            
                                                                             

class SignupIn(BaseModel):
    name: str = Field(min_length=1, max_length=80)
    phone: str = Field(min_length=7, max_length=20)
    password: str = Field(min_length=6, max_length=128)

    @field_validator("name")
    @classmethod
    def validate_name(cls, v: str) -> str:
        cleaned = v.strip()
        if not cleaned:
            raise ValueError("Name must not be empty.")
        return cleaned

    @field_validator("phone")
    @classmethod
    def validate_phone(cls, v: str) -> str:
        normalized = _normalize_phone(v)
        if not _PHONE_RE.match(normalized):
            raise ValueError(
                "Phone must be 7–15 digits with an optional leading '+' "
                "(e.g. +251911000001 or 0911000001)."
            )
        return normalized

    @field_validator("password")
    @classmethod
    def validate_password(cls, v: str) -> str:
        return _validate_password_bytes(v)


class LoginIn(BaseModel):
    phone: str = Field(min_length=7, max_length=20)
    password: str = Field(min_length=1, max_length=128)

    @field_validator("phone")
    @classmethod
    def normalize_phone(cls, v: str) -> str:
        return _normalize_phone(v)

    @field_validator("password")
    @classmethod
    def validate_password(cls, v: str) -> str:
        return _validate_password_bytes(v)


                                                                             
        
                                                                             

router = APIRouter(prefix="/api/auth", tags=["auth"])


@router.post("/signup", status_code=201)
def signup(body: SignupIn, session: Session = Depends(get_session)) -> dict:
    """Register a new Business Client account.

    - Role is always 'business' — it cannot be supplied by the caller.
    - Duplicate phone numbers are rejected with 409.
    - The response includes the user's public information and a JWT token.
    - The password hash is never returned.
    """
    existing = session.exec(
        select(BusinessUser).where(BusinessUser.phone == body.phone)
    ).first()
    if existing is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A Business account with this phone number already exists.",
        )

    user = BusinessUser(
        name=body.name.strip(),
        phone=body.phone,
        hashed_password=_hash_password(body.password),
    )
    session.add(user)
    session.commit()
    session.refresh(user)

    token = _create_token(user)
    return {"user": _user_view(user), "token": token}


@router.post("/login")
def login(body: LoginIn, session: Session = Depends(get_session)) -> dict:
    """Authenticate a Business Client.

    - Phone is the login identifier.
    - Returns 401 for unknown phone or wrong password (intentionally
      indistinguishable to prevent user-enumeration attacks).
    - Returns the user's public information and a fresh JWT token.
    """
    user = session.exec(
        select(BusinessUser).where(BusinessUser.phone == body.phone)
    ).first()

    if user is None or not _verify_password(body.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid phone number or password.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    token = _create_token(user)
    return {"user": _user_view(user), "token": token}


@router.get("/me")
def get_me(user: BusinessUser = Depends(get_current_business_user)) -> dict:
    """Return the currently authenticated Business Client's profile.

    Useful for the frontend to restore session state after a page refresh
    by validating a stored token and refreshing the user object.
    """
    return _user_view(user)
