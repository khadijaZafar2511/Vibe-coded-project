# CivicPulse AI — The Intelligence Layer for Smarter Cities

CivicPulse AI is an AI-assisted civic incident reporting, duplicate intelligence, deterministic prioritization, and city-operations platform.

## Architecture Overview

The repository enforces a strict two-app separation:

- **`frontend/`**: React 18 + Vite 6 + TypeScript + Tailwind CSS 3 + shadcn/ui + Lucide icons.
  - Communicates exclusively with the backend REST API using `fetch` (`credentials: 'include'`) and a centralized API client.
  - Frontend route guards provide UX routing only; authorization is enforced on the backend.
- **`backend/`**: Node.js (20 LTS+) + Express 4 + TypeScript + Mongoose (MongoDB Atlas) + Zod.
  - Layered request flow: `Route → Auth/RBAC → Validation → Controller → Service → Model → Response`.
  - Session security uses `HttpOnly` JWT cookies paired with double-submit CSRF tokens (`X-CSRF-Token`) and origin-restricted CORS.
  - AI vision, embeddings, duplicate detection, and deterministic priority calculation live in isolated backend services (added in Phases 2–4).

## Prerequisites

- **Node.js 20 LTS** or newer (`>=20.0.0`)
- **npm** (included with Node.js)
- **MongoDB Atlas** (or local MongoDB instance) for running the live backend and seed script

## Quick Start

### 1. Backend Setup

```bash
cd backend
cp .env.example .env
# Populate MONGODB_URI, JWT_SECRET, and SEED_* variables in backend/.env
npm install
npm run dev
```

To seed initial departments and environment-configured administrator/officer accounts:

```bash
cd backend
npm run seed
```

### 2. Frontend Setup

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

## Quality Gates & Verification Commands

Run from each respective app directory (`backend/` and `frontend/`):

| Check | Backend | Frontend |
| :--- | :--- | :--- |
| Lint | `npm run lint` | `npm run lint` |
| Typecheck | `npm run typecheck` | `npm run typecheck` |
| Tests | `npm test` | `npm test` |
| Production Build | `npm run build` | `npm run build` |

## Project Documentation

- [AI_PROJECT_GUIDE.md](./AI_PROJECT_GUIDE.md) — Architecture, stack, security, and engineering standards.
- [PRODUCT_REQUIREMENTS.md](./PRODUCT_REQUIREMENTS.md) — Product scope, user roles, journeys, and screen specifications.
- [backend/README.md](./backend/README.md) — Backend API, JWT/CSRF session strategy, and environment variables.
- [frontend/README.md](./frontend/README.md) — Frontend design tokens, routing, and development guide.
