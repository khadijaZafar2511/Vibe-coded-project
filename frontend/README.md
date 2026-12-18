# CivicPulse AI — Frontend

React 18 + Vite 6 + TypeScript + Tailwind CSS 3 + shadcn/ui + Lucide icons.

## Design Foundation

- **Palette:** Off-white/slate surfaces (`#F8FAFC` / `#FFFFFF`), deep civic navy (`#0F2942`) primary, restrained teal (`#0D9488`) operational accent, and semantic status/priority tokens paired with icons and text labels.
- **Typography:** `Plus Jakarta Sans` / `Inter` for UI copy and `JetBrains Mono` for incident reference IDs, timestamps, and priority scores.
- **Session Handling:** Uses `credentials: 'include'` with `HttpOnly` JWT cookies and automatic `X-CSRF-Token` forwarding from the double-submit CSRF cookie. No tokens are stored in `localStorage`.

## Setup & Commands

```bash
cp .env.example .env
npm install
npm run dev
```

### Quality Gates

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

## Phase 1 Routes

- `/` — Public Landing Page
- `/login` — Sign In (Citizen, Administrator, Department Officer)
- `/register` — Citizen Registration (citizens only)
- `/preview/report-form` — Representative Citizen Report Form layout (Phase 1 UI review)
- `/preview/command-center` — Representative Admin Command Center layout (Phase 1 UI review)
- `/preview/incident-detail` — Representative Incident Detail & Review layout (Phase 1 UI review)
- `/citizen`, `/admin`, `/officer` — Role-guarded authenticated portal shells
