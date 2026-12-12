# IncidentPulse

IncidentPulse is a MERN service-health and incident-tracking dashboard for small engineering teams. Register services, record incidents, collaborate through investigation timelines, and see operational metrics in one place.

<p align="center">
  <img src="docs/screenshots/dashboard.png" alt="IncidentPulse dashboard showing operational metrics and active incidents" width="900">
</p>

## What it does

- **Service registry:** maintain service ownership, environment, SLA target, and optional health endpoint.
- **Incident workflow:** report incidents, assign severity and owner, add timeline updates, record root cause, and resolve incidents.
- **Health state:** active critical incidents mark a service as `outage`; active high/medium incidents mark it `degraded`; when none remain, it returns to `operational`.
- **Endpoint monitoring:** optionally probe configured service endpoints on a schedule. Probe health is tracked separately from incident-derived service health.
- **Dashboard analytics:** review active/resolved incidents, service status totals, operational percentage, and mean time to resolve.
- **Search and pagination:** filter services and incidents; list APIs default to 20 items per page and cap page size at 100.
- **Accessible workflows:** keyboard-operable controls and dialogs, visible focus, accessible labels, and screen-reader status announcements.

## Product tour

| Incident investigation | Service registry |
| --- | --- |
| ![Incident investigation drawer with timeline updates](docs/screenshots/incident-drawer.png) | ![Service registry showing service health and ownership](docs/screenshots/services.png) |

![Report incident form](docs/screenshots/report-incident.png)

## Architecture

```mermaid
flowchart LR
  React["React + Vite dashboard"] -->|REST JSON| API["Express API"]
  API -->|Mongoose| DB[("MongoDB")]
  Monitor["Allowlisted endpoint monitor"] -->|scheduled HTTP checks| Endpoints["Registered endpoints"]
  Monitor -->|persists probe results| DB
  API -->|incident health synchronization| DB
```

The browser uses the Vite development proxy for `/api` requests. The server exposes a health endpoint at `/api/health`. Full request and response schemas are in [the OpenAPI document](docs/openapi.yaml).

## Requirements

- Node.js 20 or newer and npm
- MongoDB, local or hosted

## Local setup

1. Install the dependencies:

   ```sh
   npm run install:all
   ```

2. Copy `server/.env.example` to `server/.env`. Set `MONGODB_URI`; the remaining example values work for a local development setup.

3. Optionally add sample services and incidents:

   ```sh
   npm run seed --prefix server
   ```

4. Run the server and client in separate terminals:

   ```sh
   npm run dev:server
   npm run dev:client
   ```

   The API is at `http://localhost:5000` and the Vite client at `http://localhost:5173`.

## Configuration

| Variable | Default | Description |
| --- | --- | --- |
| `PORT` | `5000` | Express listening port |
| `MONGODB_URI` | `mongodb://127.0.0.1:27017/incidentpulse` | MongoDB connection string |
| `CLIENT_ORIGIN` | `http://localhost:5173` | Allowed browser origin for CORS |
| `NODE_ENV` | — | Set to `development`, `test`, or `production` as appropriate |
| `HEALTH_CHECK_ALLOWED_HOSTS` | empty | Comma-separated exact `URL.host` values permitted for outbound endpoint checks; empty disables checks |
| `HEALTH_CHECK_INTERVAL_MS` | `60000` | Time between health-check passes |
| `HEALTH_CHECK_TIMEOUT_MS` | `5000` | Timeout for an individual endpoint request |

### Endpoint monitor safety and behavior

Monitoring is **off until an allowlist is configured**. For example, a service at `http://api.internal:8080/health` requires `api.internal:8080` in `HEALTH_CHECK_ALLOWED_HOSTS`. Hosts are matched exactly, including a non-default port. Checks use GET, time out, and do not follow redirects. Unlisted or invalid endpoints are marked `blocked`; successful 2xx responses are `healthy`; other responses or request failures are `unhealthy`.

Endpoint probe fields (`endpointHealth`, `endpointLastCheckedAt`, `endpointLastStatusCode`, `endpointLastError`) do not change the service's incident-derived `status`. The monitor does not create incidents automatically.

## API at a glance

Base URL: `http://localhost:5000/api`

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/health` | API process health |
| `GET` | `/analytics` | Dashboard metrics |
| `GET`, `POST` | `/services` | List or register services |
| `GET`, `PATCH`, `DELETE` | `/services/{id}` | Read, update, or delete a service |
| `GET`, `POST` | `/incidents` | List or report incidents |
| `GET`, `PATCH`, `DELETE` | `/incidents/{id}` | Read, update, or delete an incident |
| `POST` | `/incidents/{id}/timeline` | Add a timeline update and optionally transition status |

Service and incident list routes accept `page` (1-based, default `1`) and `limit` (default `20`, maximum `100`) in addition to their filters. Responses include `pagination: { page, limit, total, totalPages }`; `count` is the total matching records, not just the current page. For example:

```sh
curl "http://localhost:5000/api/incidents?status=investigating&page=2&limit=10"
```

See [OpenAPI](docs/openapi.yaml) for parameters, request schemas, and response shapes.

## Observability

The server writes one-line JSON logs to stdout for completed HTTP requests, request errors, database/server startup, and monitor passes. Request records include a generated `requestId`, method, path (not query string), status code, and duration. Responses include the same ID in `X-Request-Id`. Bodies, credentials, query strings, and raw error messages are not logged.

## Tests and production build

```sh
npm run test:server
npm run test:client
npm run build:client
```

Backend integration tests use `mongodb-memory-server`; they do not require a separate MongoDB instance.

## Limitations

- **No authentication or authorization:** do not expose this application or its API to untrusted networks. Authentication was intentionally not added.
- Dashboard data refreshes on user actions; there are no WebSocket/SSE updates.
- Endpoint monitoring reports probe state but does not open incidents or calculate SLA uptime.
- Pagination is offset-based.

## Project layout

```text
server/src/
  config/       MongoDB connection
  controllers/  REST handlers
  middleware/   request logging and centralized errors
  models/       Mongoose service and incident schemas
  services/     incident health sync and endpoint monitor
  utils/        pagination, errors, structured logger
client/src/
  api/          fetch client
  components/   dashboard UI, forms, dialogs, pagination
  hooks/        accessible dialog keyboard/focus behavior
  test/         Vitest and Testing Library
docs/
  openapi.yaml            API contract
  code0-development-log.md  Detailed Code0 session log
  screenshots/            product walkthrough images
```

## AI Development Experience — Code0 (`frigga.code0`)

This project was developed and hardened in VS Code using **Code0 (`frigga.code0`)** (configured with the Copilot provider on work-item branch `code0/c-users-banespire-code0-plans-incidentpulse-operations-acces`). Five concrete activities where Code0 assisted—along with independent verification and outcomes—are summarized below (full log in [docs/code0-development-log.md](docs/code0-development-log.md)):

1. **Whole-Repository Insights & Work-Item Planning:** Used Code0 to audit the MERN codebase and generate a scoped 5-part improvement plan (excluding authentication per project scope). *Verified* against controllers/components and tracked via Code0 work item `6b1d4a92a25f3964b649ed89`.
2. **Frontend Accessibility Hardening:** Added keyboard/focus hooks (`client/src/hooks/`), accessible names for icon-only buttons, and `aria-live` announcements across modals and drawers. *Verified* with `npm run test:client` and `npm run build:client`.
3. **Bounded Pagination (`server/` & `client/`):** Implemented `server/src/utils/pagination.js` and `client/src/components/Pagination.jsx` with `page`/`limit` bounds (`max 100`) and filter-reset behavior. *Verified* via integration test in `server/tests/api.test.js`.
4. **SSRF-Safe Endpoint Health Monitor:** Code0 surfaced the outbound-request risk during planning; implemented `HEALTH_CHECK_ALLOWED_HOSTS` exact-host allowlisting, timeouts, and non-redirect checks in `server/src/services/healthMonitor.js`, keeping probe state separate from incident-derived service status. *Verified* via integration test in `server/tests/api.test.js`.
5. **Structured JSON Logging & OpenAPI Docs:** Added `server/src/utils/logger.js`, `server/src/middleware/requestLogger.js` (`X-Request-Id`), and `docs/openapi.yaml`, and refined `README.md`. *Verified* by running the full server/client test suites and production build.
