# KinetiStep Frontend

React frontend for the KinetiStep Smart Tile demo. Provides separate Admin and Business dashboards for monitoring footfall, generated energy, tile readings, analytics, reports, and simulated report purchases.

The frontend communicates with the FastAPI backend through REST APIs and supports mock data for development and offline testing.

---

## Tech stack

- React 18
- Vite 6
- JavaScript
- CSS (plain CSS with custom properties for theming)
- React Router DOM 6
- Recharts
- Lucide React

---

## Run it

Requires Node.js and npm.

```bash
cd frontend
npm install
npm run dev
```

The development server starts at `http://localhost:5173` and opens the browser automatically.

**Available scripts**

| Command | Purpose |
|---|---|
| `npm run dev` | Start the Vite development server |
| `npm run build` | Build for production |
| `npm run preview` | Preview the production build locally |

---

## Environment variables

Create a `.env` file inside the `frontend/` directory (see `.env.example`).

```env
VITE_API_BASE_URL=http://127.0.0.1:8000
VITE_USE_MOCK=true
VITE_USE_MOCK_AUTH=false
```

| Variable | Purpose |
|---|---|
| `VITE_API_BASE_URL` | Base URL of the FastAPI backend (no `/api` suffix) |
| `VITE_USE_MOCK` | When `true`, uses mock data for tile readings, analytics, reports, and shop instead of calling the backend |
| `VITE_USE_MOCK_AUTH` | When `true`, uses mock demo accounts for Business login instead of calling the backend auth endpoints |

Restart the Vite development server after changing any environment variable.

### Development configurations

**Mock data with real Business authentication (default)**
```env
VITE_USE_MOCK=true
VITE_USE_MOCK_AUTH=false
```
Mock tile and analytics data. Business signup and login call the real FastAPI backend.

**Full backend integration**
```env
VITE_USE_MOCK=false
VITE_USE_MOCK_AUTH=false
```
All data and authentication come from the real backend.

**Fully mocked development**
```env
VITE_USE_MOCK=true
VITE_USE_MOCK_AUTH=true
```
No backend calls. Uses mock data and mock demo accounts for both roles.

---

## User roles

### Admin

- Uses a frontend demo login (name and phone number, no password).
- Admin authentication is not backed by a server-side account system. It is handled entirely in the frontend using demo records.
- Views the Admin dashboard with live tile readings, charts, and controls.
- Views analytics, footfall reports, tile information, and site listings.

### Business Client

- Creates an account using their name, phone number, and password (`/signup`).
- Logs in using their phone number and password (`/login`).
- Views the Business dashboard with footfall analytics and energy summaries.
- Views and downloads footfall reports as CSV.
- Purchases simulated report products from the shop.
- Views their own purchase history and downloads purchased CSV reports.
- Business accounts are stored in the backend database. Passwords are hashed by the backend. Authentication uses JWT tokens.

---

## Pages and routes

| Route | Page | Role |
|---|---|---|
| `/` | Welcome / landing page | Public |
| `/login` | Sign in (Admin demo or Business login) | Public |
| `/signup` | Business account registration | Public |
| `/admin` | Admin Dashboard | Admin |
| `/admin/tiles` | Tile information and status | Admin |
| `/admin/locations` | Site listings (demo data) | Admin |
| `/admin/analytics` | Footfall analytics and energy summary | Admin |
| `/admin/reports` | Footfall report and CSV export | Admin |
| `/admin/clients` | Client directory (demo data) | Admin |
| `/admin/settings` | Account and system settings | Admin |
| `/business` | Business Dashboard | Business |
| `/business/tiles` | Tile information | Business |
| `/business/locations` | Site listings (demo data) | Business |
| `/business/analytics` | Footfall analytics | Business |
| `/business/reports` | Reports, CSV downloads, and shop | Business |
| `/business/payments` | Purchase history and downloaded reports | Business |

Locations and Clients pages display demo data. Backend support for location management and client accounts has not been implemented.

---

## Backend integration

The frontend uses a centralized API client (`src/api/client.js`) and service facades in `src/services/` to communicate with the FastAPI backend.

The API client handles:
- Building request URLs from `VITE_API_BASE_URL`
- Attaching `Authorization: Bearer <token>` to every request when a token is stored
- Request timeouts (15 seconds)
- HTTP error classification (401, 403, 404, 422, 5xx, network)
- CSV response passthrough for file downloads

When `VITE_USE_MOCK=true`, service facades return data from `src/services/mock/` without making network requests. When `VITE_USE_MOCK=false`, they call the real API modules in `src/api/`.

### Live dashboard updates

The Admin Dashboard uses REST polling (not WebSockets) to keep tile data current.

| Endpoint | Interval |
|---|---|
| `GET /api/tiles/{id}/live` | 5 seconds |
| `GET /api/tiles/{id}/series` | 15 seconds |
| `GET /api/tiles/{id}/log` | 10 seconds |

Summary and control data are fetched once on page load and refreshed manually using the header refresh button. All other pages (reports, analytics, payments) fetch data on load only.

Polling stops automatically when the Admin Dashboard component unmounts. Overlapping requests are prevented by an in-flight guard.

---

## Authentication

### Business authentication

| Action | Backend endpoint |
|---|---|
| Sign up | `POST /api/auth/signup` |
| Log in | `POST /api/auth/login` |
| Restore session | `GET /api/auth/me` |

Login and signup return `{ user, token }`. The JWT is stored in `localStorage` under the key `ks_token` and attached to all subsequent requests.

On page refresh, the frontend checks whether the stored token is a real JWT (three dot-separated base64url segments). If it is, `GET /api/auth/me` is called to validate it. If the token has expired or is invalid, the session is cleared and the user is redirected to `/login`.

When a backend request returns HTTP 401 and a token is present, the session is cleared once and the user is redirected to `/login` with a session-expiry message. Concurrent 401 responses fire at most one redirect.

There is no token refresh. Tokens expire after the duration configured by `JWT_EXPIRE_MINUTES` on the backend (default 24 hours).

### Admin demo authentication

Admin authentication is frontend-only. Demo credentials are checked against a local list. No network request is made. Admin demo tokens are not sent to the backend and are never validated by the backend.

### Endpoint access

Tile readings, analytics, reports, and street-light control endpoints are all public on the backend. They do not require a token. The shop order list (`GET /api/shop/orders`) requires a Business JWT and returns only the caller's own orders.

---

## Payments

Business report purchases are simulated. No real money moves and no card details are collected.

- Products are retrieved from the backend (`GET /api/shop/products`).
- Checkout creates an order marked as paid (`POST /api/shop/checkout`).
- Purchase history shows the authenticated user's own orders (`GET /api/shop/orders`).
- Purchased reports are downloaded as CSV files from the backend.

---

## Theme

The application supports light and dark modes. The theme toggle is in the application header.

The selected theme is saved to `localStorage` under the key `ks_theme` and restored on page load before the first render (no flash). The default theme is dark.

---

## Project structure

```
frontend/
├── public/
├── src/
│   ├── api/              Real API client and per-domain request modules
│   ├── components/       Reusable UI components grouped by responsibility
│   ├── context/          React contexts: Auth, Sidebar, Theme
│   ├── data/             Mock data files (demo users, locations)
│   ├── hooks/            useApi (one-shot fetch) and usePolling
│   ├── layouts/          AppLayout: shared sidebar and page shell
│   ├── pages/            Route-level page components (admin/, business/, public/)
│   ├── routes/           AppRouter and ProtectedRoute
│   ├── services/         Service facades (mock/real switching) and mock/ implementations
│   ├── styles/           Global CSS and design token variables
│   └── utils/            Formatters, download helpers, chart theme, stat colors
├── .env.example
├── package.json
└── vite.config.js
```

---

## Notes

- The prototype monitors one tile: `tile-01`.
- The backend uses SQLite for data storage.
- Tile readings are sent by the ESP32 hardware to the backend. The frontend communicates only with the FastAPI backend, not directly with the ESP32.
- The backend pre-calculates and aggregates values (totals, status labels, headline sentences, time-bucketed series). The frontend renders them without recalculating.
- Payments are simulated.
- Admin authentication is frontend-only.

---

## Related documentation

See the backend `README.md` and `API.md` in the backend repository for API details, data calculations, the ESP32 simulator, seeding instructions, and backend setup.
