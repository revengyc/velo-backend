# Velo Backend

Express.js + TypeScript + MongoDB API for authentication, event discovery, bookings, attendance, and administration.

## Implemented Features

- Strict TypeScript API with Zod environment/request validation.
- JWT authentication via HTTP-only cookies and role-based authorization.
- Pino JSON logs, request/correlation IDs, redaction, health probes, Swagger/OpenAPI, and centralized errors.
- User, event, and booking Mongoose models with indexes and duplicate-confirmation protection.
- Searchable/paginated events, organizer event lifecycle, atomic bookings, idempotency, cancellation, and seat restoration.
- Organizer attendance roster/check-in and admin statistics, activity, moderation, and user management.
- Vitest, Supertest, MongoDB Memory Server, ESLint, Prettier, seed data, and graceful process shutdown.

## Environment Variables

Copy `backend/.env.example` to `backend/.env`.

| Variable | Options / format | When to use |
|---|---|---|
| `NODE_ENV` | `development`, `test`, `production` | `development` for local work, `test` for integration tests, `production` for deployed secure behavior. |
| `PORT` | Integer `1`-`65535`; default `5000` | Set the API port locally or to the deployment platform port. |
| `MONGODB_URI` | MongoDB URI | Use local MongoDB for development and Atlas/managed MongoDB for deployed environments. |
| `JWT_SECRET` | String of at least 16 characters | Use a unique random secret in every environment; do not use the example value in production. |
| `JWT_EXPIRES_IN` | Duration such as `15m`, `1h`, or `7d`; default `7d` | Use shorter durations for higher security and longer durations for session convenience. |
| `COOKIE_NAME` | Cookie name; default `velo_token` | Change when separate applications must use isolated auth cookies. |
| `CORS_ORIGIN` | Origin or comma-separated origins | List only trusted frontend origins; separate multiple origins with commas. |
| `LOG_LEVEL` | `fatal`, `error`, `warn`, `info`, `debug`, `trace`, `silent` | Use `debug` locally, `info`/`warn` in production, and `silent` in tests. |
| `RATE_LIMIT_WINDOW_MS` | Positive milliseconds; default `900000` | Set the rate-limit measurement window. |
| `RATE_LIMIT_MAX` | Positive integer; default `200` | Set requests allowed per IP in the configured window; lower it to be more restrictive. |
| `SHUTDOWN_TIMEOUT_MS` | Positive milliseconds; default `10000` | Allow more time for graceful shutdown or reduce it for strict platform exit limits. |

## Setup and Commands

```bash
cp .env.example .env
npm install
npm run seed
npm run dev
```

```bash
npm run build
npm run lint
npm test
npm start
```

Swagger UI: `http://localhost:5000/api/docs`  
Live health: `http://localhost:5000/health/live`  
Ready health: `http://localhost:5000/health/ready`

For deployments where the frontend and API use different sites (for example, Vercel and
Render-hosted domains), set `NODE_ENV=production` and set `CORS_ORIGIN` to the exact frontend
origin, including `https://` and without a trailing slash or path. Production auth cookies use
`SameSite=None; Secure` so browsers can send them with credentialed cross-site API requests.
The frontend API client must use `withCredentials: true`.

On Render, ensure the build installs development dependencies before compiling TypeScript. With
`backend` configured as the service root directory, use `npm ci --include=dev && npm run build`
as the build command and `npm start` as the start command. Keep `NODE_ENV=production`; the explicit
`--include=dev` flag ensures TypeScript and its declaration packages are installed during builds.
