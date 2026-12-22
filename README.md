# KinetiStep

KinetiStep is an IoT kinetic energy harvesting smart tile platform with pedestrian footfall and energy analytics.

This repository combines both applications:

- `frontend/` — React 18 + Vite 6 dashboard for Admin and Business Client views.
- `kinetistep-backend/` — FastAPI + SQLModel + SQLite backend with telemetry ingestion, analytics, Business authentication (bcrypt + JWT), and a simulated report shop.

## Documentation

- Frontend setup and features: [frontend/README.md](frontend/README.md)
- Backend setup and scripts: [kinetistep-backend/README.md](kinetistep-backend/README.md)
- Backend API reference: [kinetistep-backend/API.md](kinetistep-backend/API.md)

## Quick Start

### 1. Backend

```bash
cd kinetistep-backend
cp .env.example .env
uv sync
uv run uvicorn main:app --reload --port 8000
```

Set a strong random `JWT_SECRET` in `kinetistep-backend/.env` before running in production (`ENVIRONMENT=production`).

Optional demo data for local testing:

```bash
python seed_demo.py --hours 48
```

### 2. Frontend

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

Frontend defaults to `http://127.0.0.1:5173` and connects to `VITE_API_BASE_URL` (`http://127.0.0.1:8000`).

## Scope Notes

- Business Client signup, login, and order history use the real FastAPI backend (`bcrypt` + HS256 JWT).
- Admin login is a frontend-only demo session.
- Tile telemetry, analytics, reports, and street-light control endpoints are public in this academic prototype.
- Shop purchases are simulated (no real payment gateway or card collection).
- `.env` files and SQLite databases (`smart_tile.db`) are intentionally excluded from Git.
