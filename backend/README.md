# CivicPulse AI — Backend

Node.js (20 LTS+) + Express 4 + TypeScript + Mongoose REST API for CivicPulse AI.

## Architecture & Request Flow

Every route follows:
`Route → Authentication / RBAC → Zod Validation → Controller → Service → Model → Standard JSON Envelope`

- **Controllers** handle HTTP requests/responses only; business logic lives in `services/` or module `*.service.ts`.
- **AI, duplicate detection, and priority calculation** are isolated in `src/services/` (implemented in Phases 3–4).
- **Audit trail:** `IncidentEvent` records are append-only (schema hooks block updates/deletes).

## Session & Security Strategy (JWT HttpOnly Cookie + CSRF)

1. **HttpOnly JWT Cookie:** `POST /api/auth/login` and `POST /api/auth/register` sign a JWT and store it in an `HttpOnly` cookie (`COOKIE_NAME`, default `civicpulse_token`). Tokens are never stored in `localStorage` or returned in response bodies.
2. **Cookie Flags:** `httpOnly: true`, `secure` controlled by `COOKIE_SECURE` (forced `true` in production when `COOKIE_SAME_SITE=none`), and `sameSite` (`lax` for same-site local dev; `none` for cross-origin Vercel/Render production).
3. **Double-Submit CSRF Protection:** Authenticated mutating requests (`POST`, `PUT`, `PATCH`, `DELETE`) require the `X-CSRF-Token` header to match the `CSRF_COOKIE_NAME` cookie (`GET /api/auth/csrf` bootstraps the cookie; login/register rotate it).
4. **Citizen-Only Self-Registration:** `POST /api/auth/register` strictly provisions `citizen` accounts and ignores/rejects privilege escalation fields. Admin and Officer accounts are provisioned via environment-configured seed scripts (`npm run seed`).
5. **CORS:** Restricted to `FRONTEND_ORIGIN` with `credentials: true`.

## Setup & Commands

```bash
cp .env.example .env
# Edit .env with your MongoDB URI, JWT_SECRET, and SEED_* credentials
npm install
npm run dev
```

### Seed Initial Departments & Staff Accounts

```bash
npm run seed
```

### Quality Gates

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

## Phase 1 Endpoints

| Method | Path | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Service & database health check |
| `GET` | `/api/auth/csrf` | Public | Issues/refreshes double-submit CSRF cookie |
| `POST` | `/api/auth/register` | Public | Registers a Citizen account (sets HttpOnly JWT + CSRF cookies) |
| `POST` | `/api/auth/login` | Public | Authenticates any active user role (sets HttpOnly JWT + CSRF cookies) |
| `POST` | `/api/auth/logout` | Public (CSRF-protected when authenticated) | Clears session cookie |
| `GET` | `/api/auth/me` | Authenticated | Returns current user profile |
| `GET` | `/api/departments` | Authenticated | Lists active civic departments |
