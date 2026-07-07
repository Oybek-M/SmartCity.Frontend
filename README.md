# SmartCity Frontend

A modern, real-time monitoring dashboard for smart city infrastructure — built with React 19, TypeScript, and Vite.

---

## Overview

SmartCity Frontend provides a centralized control panel for monitoring and managing urban infrastructure: organizations, buildings, rooms, IoT sensors, alerts, and users — all in one place.

**Key capabilities:**

- Real-time sensor telemetry (temperature, humidity, online/offline status)
- Multi-level hierarchy: Organization → Building → Room → Sensor
- Role-based access control (6 roles)
- Interactive dashboard with live charts and alert ticker
- Full CRUD for all entities
- JWT authentication with auto-logout on expiry
- Docker-ready production build with Nginx reverse proxy

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | React 19 |
| Language | TypeScript 6 |
| Build tool | Vite 8 |
| Styling | Tailwind CSS 4 |
| State management | Zustand 5 |
| Server state | TanStack Query v5 |
| HTTP client | Axios |
| Routing | React Router DOM v7 |
| Charts | Recharts 3 |
| Notifications | Sonner |
| Icons | Lucide React |

---

## Prerequisites

Make sure the following are installed before proceeding:

| Tool | Minimum version | Check |
|---|---|---|
| Node.js | 18.x | `node -v` |
| npm | 9.x | `npm -v` |
| Git | any | `git --version` |
| Docker *(optional)* | 24.x | `docker -v` |

---

## Quick Start (Local Development)

### 1. Clone the repository

```bash
git clone https://github.com/oybek-m/SmartCity.Frontend.git
cd SmartCity.Frontend
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure the API proxy

Open `vite.config.ts` and uncomment the proxy section, pointing it at your backend:

```ts
server: {
  host: true,
  port: 5173,
  proxy: {
    '/api': {
      target: 'http://localhost:50965',   // ← your backend URL
      changeOrigin: true,
      secure: false,
    },
  },
},
```

> All requests to `/api/*` will be forwarded to the backend during development.

### 4. Start the dev server

```bash
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

---

## Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start development server with HMR |
| `npm run build` | Type-check and build for production |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run ESLint across the project |

---

## Project Structure

```
SmartCity.Frontend/
├── public/                  # Static assets (favicon, icon sprites)
├── src/
│   ├── assets/              # Images and SVGs
│   ├── components/          # Shared UI components
│   │   ├── Layout.tsx       # App shell (sidebar + header)
│   │   ├── Modal.tsx        # Reusable modal wrapper
│   │   ├── Pagination.tsx   # Table pagination
│   │   └── ProtectedRoute.tsx
│   ├── hooks/
│   │   ├── useJwtExpiry.ts  # Auto-logout when JWT expires
│   │   └── usePermission.ts # Role-based permission helpers
│   ├── lib/
│   │   └── api.ts           # Axios instance (JWT header + 401 redirect)
│   ├── pages/
│   │   ├── DashboardPage.tsx
│   │   ├── OrganizationsPage.tsx
│   │   ├── OrganizationDetailPage.tsx
│   │   ├── BuildingsPage.tsx
│   │   ├── RoomsPage.tsx
│   │   ├── SensorsPage.tsx
│   │   ├── AlertsPage.tsx
│   │   ├── UsersPage.tsx
│   │   ├── ArchivePage.tsx
│   │   └── LoginPage.tsx
│   ├── store/
│   │   └── auth.ts          # Zustand auth store (persisted to localStorage)
│   ├── types/
│   │   └── index.ts         # All shared TypeScript interfaces
│   ├── App.tsx              # Route definitions
│   └── main.tsx             # Entry point
├── nginx.conf               # Production Nginx config
├── vite.config.ts
├── tsconfig.json
└── package.json
```

---

## Authentication & Roles

Login is handled via a JWT token returned from `POST /api/auth/login`. The token is stored in `localStorage` and attached to every API request via an Axios interceptor. The app auto-redirects to `/login` on a `401` response or JWT expiry.

### Role Hierarchy

| Role | Dashboard | View data | Create/Edit | Delete | Users & Archive | Global admin |
|---|:---:|:---:|:---:|:---:|:---:|:---:|
| `developer` | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| `superadmin` | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| `admin` | ✅ | ✅ | ✅ | ✅ | ✅ | — |
| `operator` | ✅ | ✅ | ✅ | — | — | — |
| `orgresponsible` | ✅ | ✅ | — | — | — | — |
| `viewer` | ✅ | ✅ | — | — | — | — |

---

## Pages

| Route | Page | Access |
|---|---|---|
| `/login` | Login | Public |
| `/` | Dashboard | All roles |
| `/organizations` | Organizations list | All roles |
| `/organizations/:id` | Organization detail | All roles |
| `/buildings` | Buildings | All roles |
| `/rooms` | Rooms | All roles |
| `/sensors` | Sensors | All roles |
| `/alerts` | Alerts | All roles |
| `/users` | User management | admin+ |
| `/archive` | Archive | admin+ |

---

## Production Build

### Option A — Serve the static files yourself

```bash
npm run build
# Output is in /dist — serve it with any static file server
```

### Option B — Docker (recommended)

The project includes a `Dockerfile` and `nginx.conf` ready for production.

**Build the image:**

```bash
docker build -t smartcity-frontend .
```

**Run the container:**

```bash
docker run -p 80:80 smartcity-frontend
```

The app is now available at [http://localhost](http://localhost).

**How it works in Docker:**
- Nginx serves the built React app on port `80`
- All `/api/*` requests are proxied to `http://backend:8080`
- React Router is supported via `try_files $uri /index.html`
- Static assets are cached for 7 days

### Docker Compose (with backend)

```yaml
services:
  frontend:
    build: .
    ports:
      - "80:80"
    depends_on:
      - backend

  backend:
    image: your-backend-image
    ports:
      - "8080:8080"
```

---

## Environment & Configuration

There are no `.env` files required for this project. All runtime configuration is handled through:

- **Development:** `vite.config.ts` proxy settings
- **Production:** `nginx.conf` proxy_pass directive pointing to `http://backend:8080`

If you need to change the backend URL in production, edit the `proxy_pass` line in `nginx.conf`:

```nginx
location /api/ {
    proxy_pass http://your-backend-host:port;
    ...
}
```

---

## Backend API

This frontend expects a REST API with the following base paths:

| Base path | Description |
|---|---|
| `POST /api/auth/login` | Authenticate, returns JWT |
| `GET/POST/PUT/DELETE /api/organizations` | Organizations |
| `GET/POST/PUT/DELETE /api/buildings` | Buildings |
| `GET/POST/PUT/DELETE /api/rooms` | Rooms |
| `GET/POST/PUT/DELETE /api/sensors` | Sensors |
| `GET/POST/PUT/DELETE /api/alerts` | Alerts |
| `GET/POST/PUT/DELETE /api/users` | Users |
| `GET /api/dashboard/stats` | Dashboard statistics |

All protected endpoints require the `Authorization: Bearer <token>` header.

---

## Troubleshooting

**`npm run dev` fails with port conflict**
```bash
# Change the port in vite.config.ts → server.port
```

**API calls return 404 in development**
```bash
# Make sure the proxy is uncommented in vite.config.ts and your backend is running
```

**`401 Unauthorized` loop / redirect to /login immediately**
```bash
# Your JWT has expired or is invalid — clear localStorage and log in again
# In browser console: localStorage.clear()
```

**Docker build fails**
```bash
# Make sure you run `docker build` from the project root where Dockerfile lives
```

---

## Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/your-feature`
3. Commit your changes: `git commit -m "feat: add your feature"`
4. Push to the branch: `git push origin feature/your-feature`
5. Open a Pull Request against the `main` branch

---

## License

This project is private. All rights reserved.
