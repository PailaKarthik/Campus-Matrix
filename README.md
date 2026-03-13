<<<<<<< HEAD
# Campus-Matrix
=======
# Campus Matrix Server

Production-ready backend for Campus Matrix, built with Node.js, Express, and MySQL.

## What is production-ready here

- Centralized, validated environment config at startup
- Security middleware: Helmet, CORS policy enforcement, HPP, compression
- Request correlation via `x-request-id`
- Rate limiting for API and stricter limits for authentication routes
- Graceful shutdown with timeout and DB pool cleanup
- Health probes:
  - `GET /health/live` (liveness)
  - `GET /health/ready` (readiness)
  - `GET /health` (backward-compatible health)
- Production-safe error responses (no internal stack leakage)

## Quick start

1. Install dependencies

```bash
npm install
```

2. Create env file

```bash
cp .env.example .env
```

3. Initialize database schema

```bash
mysql -u <user> -p < database/schema.sql
```

4. Run in development

```bash
npm run dev
```

5. Run in production mode

```bash
npm start
```

## Required production configuration

Set these values before deployment:

- `NODE_ENV=production`
- `JWT_SECRET` must be a strong non-default secret (minimum 32 characters)
- `DB_HOST`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `DB_PORT`
- `CORS_ORIGIN` set to trusted frontend origins (do not use `*`)
- `ADMIN_EMAILS` set to allowed admin accounts
- `API_BASE_URL` set to your public API URL
- `TRUST_PROXY=true` when behind a load balancer / reverse proxy

If invalid production settings are detected, startup fails early with a clear config error.

## Scripts

- `npm run dev` - Start with nodemon
- `npm start` - Start server
- `npm test` - Run tests
- `npm run test:watch` - Run tests in watch mode

## Frontend CORS integration

Set these values in your backend environment:

- `CORS_ORIGIN`
  - Local dev example:
    - `http://localhost:5173,http://localhost:3000`
  - Production example:
    - `https://app.example.com,https://admin.example.com`
  - Wildcard subdomain example:
    - `https://*.example.com`
- `CORS_ALLOW_CREDENTIALS=true` when frontend uses cookies/session auth
- `CORS_ALLOWED_HEADERS=Content-Type,Authorization,X-Request-Id`
- `CORS_EXPOSED_HEADERS=X-Request-Id`

Notes:

- If you use `CORS_ALLOW_CREDENTIALS=true` in production, do not use `CORS_ORIGIN=*`.
- Preflight (`OPTIONS`) requests are handled automatically.
- Bearer token auth in `Authorization` header works out of the box with the defaults above.

## Testing modes

- Default `npm test` runs stable unit/smoke tests.
- Integration tests are present and gated by `RUN_INTEGRATION_TESTS=true`.

## Health endpoints

- `GET /health/live`
  - Returns process liveness only.
- `GET /health/ready`
  - Returns readiness based on dependency checks (database).
  - In production, returns `503` when DB is not reachable.
- `GET /health`
  - Backward-compatible endpoint for existing clients.

## Deployment checklist

1. Use Node.js 18+ runtime
2. Provide all production env vars from `.env.example`
3. Run schema migration (`database/schema.sql`)
4. Verify:
   - `/health/live` returns `200`
   - `/health/ready` returns `200`
5. Set monitoring on 5xx errors and latency
6. Rotate `JWT_SECRET` and DB credentials securely

>>>>>>> 91f0bd5 (Initial Commit - pushing code)
