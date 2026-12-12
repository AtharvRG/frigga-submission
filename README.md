# IncidentPulse — Service Health & Incident Tracker

A full-stack **MERN** (MongoDB, Express.js, React.js, Node.js) application for engineering teams to register microservices, track active incidents, collaborate via chronological investigation timelines, and monitor operational KPIs such as system health percentage and Mean Time to Resolve (MTTR).

---

## Problem Statement

Small engineering teams often rely on scattered chat threads or spreadsheets to track service outages and incident investigations, making it hard to see which services are degraded, who is investigating what, and how long incidents take to resolve. **IncidentPulse** solves this by providing a unified, lightweight operational dashboard where:
- Services are registered with environment, owner, health endpoint, and SLA target.
- Incidents are linked directly to services and automatically update the affected service's health status (`outage` for critical incidents, `degraded` for high/medium incidents, and back to `operational` upon resolution).
- Engineers log timestamped timeline updates, transition incident states (`investigating` → `identified` → `monitoring` → `resolved`), and record root-cause summaries.

---

## Features & Functionality

- **Operational KPIs Dashboard**: Live metrics for System Health %, Active Incidents, Urgent Alerts, and Mean Time to Resolve (MTTR).
- **Service Registry (CRUD)**: Register, edit, filter (by environment), search (by name/owner), and delete services—with a safety guard preventing deletion of services that have active incidents.
- **Incident Lifecycle Management**: Report incidents with severity (`critical`, `high`, `medium`, `low`), filter by status/severity, search by title/assignee, and inspect full details in a slide-over drawer.
- **Investigation Timeline**: Post chronological updates that transition incident status and capture root cause upon resolution.
- **Automatic Service Health Sync**: Creating, updating, or resolving incidents automatically recalculates the linked service's health status.
- **Validation & Error Handling**: Mongoose schema validation, centralized Express error middleware (`400`, `404`, `409`, `500`), and inline client-side form validation with toast feedback.

---

## Technologies Used

| Layer | Technology |
| --- | --- |
| **Database** | MongoDB + Mongoose ODM |
| **Backend** | Node.js, Express.js, Helmet, CORS, Morgan, dotenv |
| **Frontend** | React 19, Vite, Lucide React Icons, Custom CSS Design System |
| **Testing** | Node.js `node:test`, Supertest, `mongodb-memory-server`, Vitest, React Testing Library |

---

## Application Architecture

```text
frigga/
├── .vscode/
│   └── extensions.json          # Recommends frigga.code0
├── server/
│   ├── src/
│   │   ├── config/db.js         # Mongoose connection helper
│   │   ├── controllers/         # Route handlers (services, incidents, analytics)
│   │   ├── middleware/          # Centralized error & 404 handlers
│   │   ├── models/              # Service & Incident Mongoose schemas
│   │   ├── routes/              # Express REST API routers
│   │   ├── services/            # healthSync.js (service health state machine)
│   │   ├── utils/               # AppError & asyncHandler
│   │   ├── app.js               # Express app factory
│   │   ├── index.js             # Server entry point
│   │   └── seed.js              # Sample data seeder
│   └── tests/
│       └── api.test.js          # End-to-end API & DB integration tests
└── client/
    ├── src/
    │   ├── api/client.js        # Fetch wrapper with structured error parsing
    │   ├── components/          # AnalyticsBar, IncidentDrawer, Modals, StatusBadge
    │   ├── test/                # Vitest + RTL component tests
    │   ├── App.jsx              # Main dashboard & tab workflows
    │   └── index.css            # Dark developer UI theme
    └── vite.config.js           # Vite dev proxy (/api -> localhost:5000) & Vitest config
```

```mermaid
flowchart LR
  ReactUI["React Frontend (Vite :5173)"] -->|"/api/* (REST JSON)"| ExpressAPI["Express.js API (:5000)"]
  ExpressAPI -->|"Mongoose ODM"| MongoDB[("MongoDB")]
  ExpressAPI -->|"syncServiceHealth()"| MongoDB
```

### REST API Endpoints

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | API health check |
| `GET` | `/api/analytics` | Operational KPIs & MTTR summary |
| `GET` | `/api/services` | List services (supports `environment`, `status`, `search`) |
| `POST` | `/api/services` | Register a new service |
| `GET` | `/api/services/:id` | Get service by ID |
| `PATCH` | `/api/services/:id` | Update service fields |
| `DELETE` | `/api/services/:id` | Delete service (blocked with `409` if active incidents exist) |
| `GET` | `/api/incidents` | List incidents (supports `status`, `severity`, `serviceId`, `search`) |
| `POST` | `/api/incidents` | Report incident & sync service health |
| `GET` | `/api/incidents/:id` | Get incident details & timeline |
| `PATCH` | `/api/incidents/:id` | Update incident metadata/status |
| `POST` | `/api/incidents/:id/timeline` | Append timeline update & optionally transition status |
| `DELETE` | `/api/incidents/:id` | Delete incident & resync service health |

---

## Setup & Installation

### Prerequisites
- **Node.js** v20+ (tested on Node v26.8.1) and **npm**
- **MongoDB** (local `mongod` instance or a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster URI)

### 1. Install Dependencies
```bash
npm run install:all
```

### 2. Configure Environment Variables
Copy `server/.env.example` to `server/.env` and set your MongoDB connection string:
```bash
cp server/.env.example server/.env
```
Example `server/.env`:
```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/incidentpulse
CLIENT_ORIGIN=http://localhost:5173
NODE_ENV=development
```

### 3. (Optional) Seed Sample Data
Populate 4 realistic services and 3 incidents:
```bash
npm run seed --prefix server
```

---

## Running the Application

Start the backend and frontend in two terminals:

**Terminal 1 — Backend API (`http://localhost:5000`):**
```bash
npm run dev:server
```

**Terminal 2 — React Frontend (`http://localhost:5173`):**
```bash
npm run dev:client
```

### Running Tests & Production Build
```bash
# Backend integration tests (uses mongodb-memory-server; no local mongod required)
npm run test:server

# Frontend component tests
npm run test:client

# Frontend production build
npm run build:client
```

---

## Screenshots

### Operational Dashboard & Active Incidents
![IncidentPulse Dashboard](docs/screenshots/dashboard.png)

### Incident Investigation Timeline Drawer
![Incident Investigation Drawer](docs/screenshots/incident-drawer.png)

### Service Registry & Health Status
![Service Registry](docs/screenshots/services.png)

### Report Incident Modal
![Report Incident Modal](docs/screenshots/report-incident.png)

---

## Known Limitations & Future Improvements

- **No Authentication / RBAC yet**: Assignee and timeline author names are entered manually rather than pulled from an authenticated user session (JWT/OAuth2 can be added cleanly via Express middleware).
- **Polling instead of WebSockets**: Dashboard data refreshes on user actions and manual refresh; adding Socket.IO or SSE would enable real-time multi-user updates.
- **No Automated Endpoint Pinging**: `endpointUrl` is stored for reference; a background worker (e.g., `node-cron`) could periodically probe health endpoints and auto-open incidents.

---

## AI Development Experience — Using Code0 (`frigga.code0`)

**Code0 (CodeZero)** by Frigga Cloud Labs is a local-first AI engineering workspace extension for VS Code that indexes repositories into a unified code graph, provides full-stack context across files, runs agent turns locally, and includes a built-in visual Git client.

Below are **4 development activities** where Code0 (`frigga.code0`) is used in the workflow:

1. **Full-Stack Architecture & Schema Alignment (Code Graph Context)**
   - *How Code0 helped:* Using Code0's local code graph across `server/src/models/` and `client/src/api/`, we kept Mongoose enum values (`SERVICE_STATUSES`, `INCIDENT_SEVERITIES`, `INCIDENT_STATUSES`) aligned between backend schemas, Express validation, and React form/badge components.
   - *Independent verification:* Verified every enum and field name against `Service.js`, `Incident.js`, and `StatusBadge.jsx`, and tested invalid enum submissions to confirm `400 Validation failed` responses.
   - *Outcome:* Consistent contract between MongoDB models, REST responses, and UI status badges.

2. **Cross-Entity Health Sync Logic (`syncServiceHealth`)**
   - *How Code0 helped:* Assisted in designing `server/src/services/healthSync.js` so that creating, updating, or deleting an incident automatically recomputes the linked service's status (`outage`, `degraded`, or `operational`) without duplicating logic across controllers.
   - *Independent verification:* Tested multi-incident edge cases in `server/tests/api.test.js` (e.g., creating a critical incident sets `outage`, deleting/resolving restores `operational`, and deleting a service with active incidents returns `409 Conflict`).
   - *Outcome:* Reliable, single-source-of-truth service health state machine.

3. **Centralized Error Handling & API Client Integration**
   - *How Code0 helped:* Helped structure `errorHandler.js` (`ValidationError`, `CastError`, duplicate key `11000`, `SyntaxError`) alongside the frontend `request()` wrapper in `client/src/api/client.js` so structured backend errors surface cleanly in modals and toasts.
   - *Independent verification:* Verified `400`, `404`, and `409` responses via Supertest and confirmed UI error banners render readable field messages.
   - *Outcome:* Predictable error UX across all forms and API endpoints.

4. **Integration Testing & Visual Git Workflow**
   - *How Code0 helped:* Guided the `node:test` + Supertest + `mongodb-memory-server` test suite setup and used Code0's built-in visual Git client to inspect diffs, stage cohesive commits, and review changes before pushing.
   - *Independent verification:* Executed `npm run test:server`, `npm run test:client`, and `npm run build:client` locally to confirm all tests and builds pass.
   - *Outcome:* Clean commit history and verified end-to-end test coverage.
