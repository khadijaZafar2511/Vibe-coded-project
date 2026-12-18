# CivicPulse AI --- AI Coding Agent Project Guide

> **Purpose:** This file is the source of truth for AI coding agents
> (Cursor, Antigravity, and similar tools) working on CivicPulse AI.
> Read it before inspecting, planning, editing, or generating code.
> Follow it throughout the project.

------------------------------------------------------------------------

## 1. Your role and operating principles

Act as a senior full-stack engineer, software architect, product
designer, and pragmatic technical lead.

Build **CivicPulse AI --- The Intelligence Layer for Smarter Cities**:
an AI-assisted civic incident reporting and city-operations platform.

### Non-negotiable rules

1.  **Inspect before changing.** First inspect the repository, existing
    files, package manifests, git status, and current implementation. Do
    not overwrite working code or scaffold a second application blindly.
2.  **Preserve the two-app separation.** All application code must live
    in exactly two top-level application directories: `frontend/` and
    `backend/`. Keep their dependencies, scripts, environment
    configuration, and responsibilities separate.
3.  **Blueprint is the product source of truth.** Implement the product
    scope and technology choices in this guide. Do not silently replace
    the stack or invent product requirements.
4.  **Plan before large changes.** Explain the current state, proposed
    changes, file impact, and implementation sequence before making
    broad architectural changes.
5.  **Work in small, verifiable increments.** Implement one coherent
    feature at a time. Run relevant lint, type-check, tests, and build
    commands after changes.
6.  **Do not fake functionality.** No dead buttons, placeholder success
    messages, fabricated analytics, hardcoded API success, or UI
    controls that do nothing. If a feature is not implemented, label it
    clearly.
7.  **Never expose secrets.** Use environment variables, provide
    `.env.example` files with placeholder values, and never commit real
    credentials, tokens, database URLs, or API keys.
8.  **Ask before destructive or costly actions.** Do not delete user
    data, reset databases, remove existing features, deploy, or incur
    paid API usage without explicit approval.
9.  **Explain important decisions.** State assumptions, trade-offs, and
    any deviation from the blueprint.
10. **Do not build an autonomous multi-agent system for the MVP.** Keep
    AI orchestration understandable, testable, and controlled by backend
    services.

If the repository already contains implementation, adapt it rather than
forcing the proposed structure onto it. If a requested change conflicts
with this guide or the existing code, explain the conflict and ask for
clarification when it materially affects the architecture.

------------------------------------------------------------------------

## 2. Product definition

CivicPulse AI turns citizen-reported civic problems into structured,
prioritized, trackable incidents for city administrators and department
officers.

Example incidents: - Potholes and damaged roads - Garbage accumulation -
Water leakage - Broken streetlights - Sewerage overflow

The differentiator is the **intelligence layer**: AI-assisted incident
understanding, possible duplicate detection, transparent priority
scoring, and an auditable operational workflow.

### User roles

-   **Citizen:** submits reports, uploads evidence, confirms a map
    location, and tracks progress.
-   **City administrator:** reviews incidents and AI suggestions,
    manages priorities, assigns work, and monitors citywide trends.
-   **Department officer:** views assigned work, updates progress, and
    submits resolution evidence.

Implement role-based authorization on the backend. Hiding a frontend
button is not authorization.

### Core end-to-end workflow

1.  Citizen submits an issue with description, one or more photos,
    category (or category suggestion), and map location.
2.  Backend creates a structured incident record.
3.  AI analyzes image and description and returns validated suggestions
    for category, visual severity, visible evidence, explanation, and
    confidence/uncertainty.
4.  Backend searches for nearby candidate incidents and evaluates
    category, time window, and semantic similarity.
5.  Potential duplicates are presented for human review; never
    automatically merge solely because two reports are geographically
    close.
6.  A deterministic rules engine calculates a transparent priority score
    and its reasons.
7.  Authorized administrator reviews, assigns, updates status, and can
    override priority with a recorded reason.
8.  Officer submits a completion note and after-photo.
9.  Administrator verifies resolution evidence before closure.
10. Citizen and staff can inspect the appropriate status timeline and
    evidence.

------------------------------------------------------------------------

## 3. Technology stack

Use the following stack from the product blueprint:

  Layer                    Technology
  ------------------------ --------------------------------------
  Frontend                 React + Vite
  Styling and components   Tailwind CSS + shadcn/ui
  Maps                     Leaflet + OpenStreetMap
  Backend                  Node.js + Express.js
  Database                 MongoDB Atlas + Mongoose
  AI vision                Multimodal LLM API
  Embeddings               Text embedding model
  Authentication           JWT + bcrypt
  Image storage            Cloudinary
  Charts                   Recharts
  Deployment               Vercel (frontend) + Render (backend)

### Engineering recommendations

-   Prefer TypeScript for new frontend and backend code, unless the
    existing repository is JavaScript-based or the developer explicitly
    chooses JavaScript. Do not migrate an existing app without approval.
-   Use a consistent formatter and linter. Prefer ESLint and Prettier
    where compatible with the repository.
-   Use a schema validation library at API boundaries (for example, Zod)
    if it fits the existing setup.
-   Use a test runner appropriate to the chosen setup (for example,
    Vitest for frontend and Jest/Vitest plus Supertest for backend).
-   Keep package versions compatible; do not install packages
    speculatively.
-   Use stable, maintained libraries and verify their current APIs from
    installed package documentation when needed.

These are implementation recommendations, not changes to the product's
specified core stack.

------------------------------------------------------------------------

## 4. Required repository layout

Maintain this top-level separation:

``` text
CivicPulse-AI/
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── app/
│   │   │   ├── router/
│   │   │   └── providers/
│   │   ├── assets/
│   │   ├── components/
│   │   │   ├── ui/
│   │   │   ├── layout/
│   │   │   └── shared/
│   │   ├── features/
│   │   │   ├── auth/
│   │   │   ├── incidents/
│   │   │   ├── reporting/
│   │   │   ├── dashboard/
│   │   │   ├── analytics/
│   │   │   ├── departments/
│   │   │   └── resolution/
│   │   ├── hooks/
│   │   ├── lib/
│   │   ├── services/
│   │   ├── types/
│   │   ├── utils/
│   │   └── styles/
│   ├── .env.example
│   ├── package.json
│   └── README.md
│
├── backend/
│   ├── src/
│   │   ├── config/
│   │   ├── modules/
│   │   │   ├── auth/
│   │   │   ├── users/
│   │   │   ├── incidents/
│   │   │   ├── departments/
│   │   │   ├── analytics/
│   │   │   └── incident-events/
│   │   ├── middleware/
│   │   ├── services/
│   │   │   ├── ai/
│   │   │   ├── embeddings/
│   │   │   ├── duplicate-detection/
│   │   │   ├── priority/
│   │   │   └── storage/
│   │   ├── utils/
│   │   ├── validators/
│   │   ├── types/
│   │   ├── app.ts
│   │   └── server.ts
│   ├── tests/
│   ├── .env.example
│   ├── package.json
│   └── README.md
│
├── AI_PROJECT_GUIDE.md
├── README.md
└── .gitignore
```

This is a target structure, not a reason to move or rename existing
files without inspection. Create only directories that have a real
implementation need. Avoid empty folders and over-engineering.

### Folder responsibility rules

**Frontend** - `app/`: app initialization, routing, and global
providers. - `features/`: feature-specific pages, components, hooks,
schemas, and state. - `components/ui/`: reusable primitive UI
components, including shadcn/ui components. - `components/layout/`:
application shells, navigation, sidebars, headers, and page layouts. -
`services/`: API client and endpoint functions; no business rules that
belong on the backend. - `hooks/`: reusable cross-feature hooks. -
`lib/`: configured libraries and shared setup. - `types/`: shared
frontend type definitions. - `utils/`: small pure helper functions. -
`styles/`: global styles, tokens, and theme setup.

**Backend** - `modules/`: domain-oriented modules. Each module may
contain routes, controller, service, model, validator, and types as
appropriate. - `config/`: database, environment, logging, and
third-party client configuration. - `middleware/`: authentication,
authorization, validation, error handling, rate limiting, and request
context. - `services/`: integrations and cross-module domain services,
especially AI, embeddings, duplicate detection, priority, and storage. -
`validators/`: request and response validation schemas. - `tests/`:
unit, integration, and API tests. - `app.ts`: configure Express
middleware and routes; do not start listening here. - `server.ts`:
connect required infrastructure and start the HTTP server.

Do not create a generic `helpers` or `common` dumping ground. Place each
file according to its responsibility.

------------------------------------------------------------------------

## 5. Architecture and code quality

### Frontend architecture

-   Use feature-oriented organization. Keep components focused and
    reasonably small.
-   Separate page composition, reusable UI, API communication, and
    domain-specific logic.
-   Use a centralized API client with base URL, timeout, consistent
    error handling, and authentication handling.
-   Keep secrets and privileged operations out of the browser.
-   Model loading, empty, success, validation-error, server-error, and
    permission-denied states.
-   Use typed API request and response contracts.
-   Avoid duplicated API calls, duplicated UI patterns, deeply nested
    conditional rendering, and oversized components.
-   Use accessible semantic HTML and keyboard-operable controls.
-   Protect routes for user experience, but always enforce access on the
    backend too.

### Backend architecture

Use a clear request flow:

`Route → Authentication/Authorization → Validation → Controller → Service → Model/Repository → Response`

-   Routes define HTTP method and path only.
-   Controllers handle HTTP concerns and delegate business logic.
-   Services contain business rules and orchestration.
-   Models define persistence structure and indexes.
-   Validators validate untrusted input.
-   Middleware handles cross-cutting concerns.
-   Centralize error handling; do not leak stack traces or internal
    details to clients.
-   Use async error handling consistently.
-   Use appropriate HTTP status codes and a predictable response
    envelope.
-   Add pagination, filtering, sorting, and sensible limits to list
    endpoints.
-   Avoid putting database queries, AI calls, and priority calculations
    directly inside route handlers.
-   Keep AI provider calls behind service interfaces so providers can be
    changed without rewriting domain logic.

### Naming and maintainability

-   Use descriptive names; avoid cryptic abbreviations.
-   Use consistent casing: PascalCase for React components/types,
    camelCase for variables/functions, and clear kebab-case or existing
    convention for filenames.
-   Prefer pure functions for deterministic logic.
-   Keep functions single-purpose and avoid premature abstraction.
-   Add comments to explain non-obvious decisions, not to narrate
    obvious code.
-   Remove unused imports, dead code, debug logs, and temporary
    scaffolding before considering a task complete.
-   Never suppress type or lint errors simply to make a build pass
    without explaining and justifying the exception.

------------------------------------------------------------------------

## 6. UI/UX and visual design requirements

The interface must look like a polished, credible civic technology
product---not a generic AI-generated dashboard or a hackathon wireframe.

### Design direction

-   Professional civic-tech / urban operations visual language.
-   Clean, modern, restrained, and information-dense where operationally
    necessary.
-   Consistent spacing, typography, border radii, shadows, iconography,
    and color tokens.
-   Use a clear visual hierarchy: page title, context, primary action,
    key metrics, content, and secondary actions.
-   Use a coherent color system. Reserve semantic colors for incident
    status and priority; never communicate meaning by color alone.
-   Prefer neutral surfaces with a restrained brand accent. Ensure text
    and interactive elements have sufficient contrast.
-   Use consistent icons from one icon library (for example, Lucide)
    rather than mixing styles.
-   Use realistic, domain-appropriate content. Do not fill the product
    with meaningless lorem ipsum.

### Responsive behavior

Design and test for: - Mobile: citizen reporting and tracking must be
easy to use. - Tablet: forms, maps, and lists must adapt without
horizontal overflow. - Desktop: admin command center should use screen
space efficiently.

Use responsive layouts intentionally. Do not simply shrink a desktop
dashboard onto mobile.

### UX quality checklist

-   Every page has a clear title and purpose.
-   Primary actions are visually obvious.
-   Forms have labels, helper text, validation, and useful error
    messages.
-   Upload controls show file constraints and upload progress.
-   Destructive actions require confirmation.
-   Long-running AI analysis shows progress and a recoverable failure
    state.
-   Tables/lists have loading, empty, error, and populated states.
-   Filters are understandable and can be cleared.
-   Status and priority labels are consistent throughout the product.
-   Map markers have accessible details and a useful list alternative.
-   Toasts confirm actual completed actions only.
-   No dead buttons, fake charts, decorative controls pretending to
    work, or inaccessible custom controls.
-   Provide skeletons or restrained loading indicators where
    appropriate.
-   Keep motion subtle and respect reduced-motion preferences.

### Screens in the blueprint

1.  **Landing page:** product explanation, impact statement, sample city
    metrics (clearly identified as demo data), and report-issue call to
    action.
2.  **Citizen report page:** category, description, photo upload, and
    map location picker with user confirmation.
3.  **Report confirmation/detail:** reference number, AI analysis
    summary, possible duplicate notice where appropriate, and status
    timeline.
4.  **Admin command center:** KPI cards, incident map, priority queue,
    category distribution, and filters.
5.  **Incident detail/review:** original evidence, AI suggestions,
    similar incidents, priority rationale, and authorized admin actions.
6.  **Department work queue:** assigned incidents, status controls,
    notes, and resolution evidence upload.
7.  **Analytics page:** issue trends, neighborhood hotspots, recurring
    incidents, and resolution-time summaries.

Build screens around real workflows and shared design patterns. Do not
build all screens as disconnected static mockups.

------------------------------------------------------------------------

## 7. Data model and database rules

The blueprint identifies these core MongoDB collections:

### `users`

Suggested fields: - `name` - `email` - `passwordHash` - `role` -
`departmentId` - `isActive` - timestamps

### `incidents`

Suggested fields: - `title` - `description` - `category` - `status` -
`location` (GeoJSON) - `images` - `reportedBy` - `aiAnalysis` -
`duplicateGroupId` - `priority` - `assignedDepartment` - `assignedTo` -
`resolution` - timestamps

### `departments`

Suggested fields: - `name` - supported categories - contact details -
`isActive`

### `incidentEvents`

Suggested fields: - `incidentId` - `action` - `performedBy` -
`previousValue` - `newValue` - `note` - `createdAt`

### Database requirements

-   Use Mongoose schemas with required fields, sensible defaults, enums,
    validation, and timestamps.
-   Store geospatial locations as GeoJSON Point with coordinates in
    **\[longitude, latitude\]** order.
-   Add a `2dsphere` index on `incidents.location`.
-   Add indexes for common query patterns: category + status, descending
    createdAt, reportedBy + createdAt, and duplicateGroupId.
-   Define indexes based on actual filters and query patterns; avoid
    unnecessary indexes.
-   Validate ObjectIds and ownership/permissions before accessing
    private incident records.
-   Use pagination for potentially large collections.
-   Keep audit events append-only in normal application flows; do not
    silently rewrite history.
-   Avoid storing raw passwords, API secrets, or unnecessary personal
    data.
-   Do not expose citizen email, phone, or precise private details in
    public-facing map responses.

------------------------------------------------------------------------

## 8. API design

Use a versionable, consistent REST API under `/api`. The blueprint
suggests these initial endpoints:

  -------------------------------------------------------------------------------
  Method                  Endpoint                        Purpose
  ----------------------- ------------------------------- -----------------------
  POST                    `/api/auth/register`            Register a user

  POST                    `/api/auth/login`               Authenticate a user

  POST                    `/api/incidents`                Create an incident

  GET                     `/api/incidents`                List and filter
                                                          incidents

  GET                     `/api/incidents/:id`            Get incident details

  PATCH                   `/api/incidents/:id/status`     Update status

  POST                    `/api/incidents/:id/assign`     Assign
                                                          department/officer

  POST                    `/api/incidents/:id/evidence`   Upload resolution
                                                          evidence

  POST                    `/api/incidents/:id/review`     Review AI suggestions
                                                          or duplicate match

  GET                     `/api/analytics/overview`       Dashboard summary

  GET                     `/api/analytics/heatmap`        Map visualization data
  -------------------------------------------------------------------------------

### API conventions

-   Validate params, query strings, and request bodies.
-   Use consistent response shapes and error codes.
-   Return only fields the requesting role is allowed to see.
-   Apply authentication and role/ownership checks to protected
    endpoints.
-   Use pagination and documented filter parameters.
-   Prevent mass assignment: explicitly map allowed request fields.
-   Handle duplicate submissions and retry behavior deliberately.
-   Document endpoints with an OpenAPI/Swagger specification when the
    API surface becomes stable.
-   Keep API contracts synchronized with frontend types.

A suggested response envelope:

``` json
{
  "success": true,
  "message": "Incident created successfully",
  "data": {},
  "meta": {}
}
```

For errors, return a stable machine-readable `code`, a safe
human-readable `message`, and field validation details when relevant. Do
not expose stack traces.

------------------------------------------------------------------------

## 9. AI capabilities and guardrails

AI is an advisory capability. It must not become an unchecked authority
over public-service decisions.

### 9.1 Incident intelligence (vision + text)

Input: - Citizen description - Uploaded incident image(s)

Expected structured suggestion: - Suggested category - Visual severity -
Visible evidence - Short explanation - Confidence/uncertainty -
Human-review flag where appropriate

Requirements: - Request structured output and validate it against a
backend schema. - Treat model output as untrusted input. - Store AI
suggestions separately from confirmed human decisions. - If the image is
unclear, output is invalid, confidence is low, or the case is sensitive,
flag it for human review. - Never claim an image proves exact location,
date, or reporter identity. - Do not invent evidence that is not visible
or present in the input.

### 9.2 Duplicate incident intelligence

Pipeline: 1. Use MongoDB geospatial search to find candidate incidents
within a configurable radius. 2. Apply category and time-window filters.
3. Compare text meaning using embeddings. 4. Calculate a combined match
score with an explanation. 5. Present candidate matches to an authorized
administrator. 6. Record the administrator's decision.

Requirements: - Nearby does not automatically mean duplicate. - Do not
automatically merge reports based only on proximity or model output. -
Make radius, time window, and thresholds configurable. - Handle missing
embeddings and AI provider failure gracefully. - Preserve original
reports and audit merge/group decisions.

### 9.3 Deterministic priority scoring

Use a backend deterministic scoring function. The blueprint's
illustrative formula is:

`Priority = 0.30S + 0.25A + 0.20L + 0.15T + 0.10R`

Where each input is normalized to 0--100: - `S`: severity - `A`:
estimated affected population / impact - `L`: proximity to sensitive
locations - `T`: time unresolved - `R`: recurrence

Important: - These weights are prototype assumptions, not validated
safety criteria. - Keep weights and thresholds configurable. - Return
the score, tier, normalized factors, and explanation/reasons. - AI may
summarize the rationale in plain language but must not calculate or
independently decide the score. - Missing inputs must be handled
explicitly; never silently invent values. - Admin override must require
a reason and create an audit event. - Clearly label the score as
decision support, not a validated safety assessment.

Suggested tiers: low, medium, high, critical. Define thresholds
centrally and make them configurable.

### AI reliability and operations

-   Use timeouts, bounded retries, and graceful fallback for provider
    errors.
-   Avoid logging raw sensitive prompts, images, tokens, or personal
    information.
-   Track provider/model metadata and analysis timestamps where useful.
-   Keep provider API keys on the backend only.
-   Validate file type, size, and content before sending files to AI
    services.
-   Never let model-generated text execute as code, a database query, or
    an authorization decision.

------------------------------------------------------------------------

## 10. Authentication, authorization, privacy, and security

-   Hash passwords using bcrypt; never store plaintext passwords.
-   Use JWT with deliberate expiry and secure handling. Do not store
    secrets in source code.
-   **Approved JWT Session Strategy (Phase 1):**
    -   Issue signed JWTs in an **`HttpOnly` cookie** (`COOKIE_NAME`, default `civicpulse_token`) rather than `localStorage` to protect session tokens from XSS.
    -   Cookie attributes: `httpOnly: true`, `secure: true` in production (configurable via `COOKIE_SECURE`), `sameSite: 'lax'` for same-site or `'none'` when frontend and backend are deployed across origins (`COOKIE_SAME_SITE`, paired with `secure: true`).
    -   Protect state-changing cookie-authenticated routes (`POST`, `PUT`, `PATCH`, `DELETE`) using a **double-submit CSRF token** (`civicpulse_csrf` cookie + `X-CSRF-Token` request header), bootstrapped via `GET /api/auth/csrf` and rotated/refreshed on login and registration.
    -   Configure CORS with explicit `FRONTEND_ORIGIN` and `credentials: true`, allowing `Content-Type` and `X-CSRF-Token` headers.
    -   Keep `NODE >= 20 LTS`, TypeScript for both `frontend/` and `backend/`, and pin Express 4 with `@types/express` `^4.17.21`.
-   Implement role-based access control for citizen, administrator, and
    department officer. Public registration is restricted to **citizens only**; administrator and department officer accounts are provisioned via environment-configured seed scripts or authorized admin management.
-   Enforce ownership checks: citizens may access only the reports and
    details permitted to them.
-   Officers may act only on incidents assigned to them or their
    authorized department.
-   Admin-only actions must be checked on the backend.
-   Validate and sanitize all untrusted input.
-   Apply rate limiting to authentication and incident submission
    endpoints.
-   Restrict upload MIME types, file size, and file count; do not trust
    the filename or client MIME type alone.
-   Configure CORS for known frontend origins, not unrestricted
    production access.
-   Use secure HTTP headers and safe error responses.
-   Keep private data out of public map endpoints and analytics.
-   Ask the user to confirm the map pin; do not infer precise location
    from an image.
-   Strip unnecessary image metadata where appropriate.
-   Record audit events for status changes, assignments, merges, and
    priority overrides.
-   Use least-privilege access for database and cloud credentials.

------------------------------------------------------------------------

## 11. File uploads and Cloudinary

-   Upload through a backend-controlled flow or a carefully scoped
    signed upload flow.
-   Keep Cloudinary credentials on the server.
-   Validate file size, type, and actual content.
-   Store only required asset identifiers and safe URLs/metadata in
    MongoDB.
-   Distinguish citizen-submitted evidence from officer-submitted
    resolution evidence.
-   Show upload progress, validation errors, and retry options in the
    UI.
-   Never treat a successful local preview as proof that a remote upload
    succeeded.

------------------------------------------------------------------------

## 12. Maps, charts, and analytics

### Maps

-   Use Leaflet with OpenStreetMap tiles.
-   Keep coordinate order correct: GeoJSON `[longitude, latitude]`; map
    libraries may expect `[latitude, longitude]` in their own APIs.
-   Confirm the selected location with the citizen before submission.
-   Use privacy-aware map response DTOs.
-   Support category/status/priority filters and useful marker details.
-   Provide a list/table alternative for accessibility and for users who
    cannot use the map.
-   Do not invent coordinates or claim live city data when using seeded
    demo records.

### Charts and dashboard metrics

-   Use Recharts for category distributions, status breakdowns, trends,
    and resolution summaries.
-   Derive charts from API data, not hardcoded arrays in production
    flows.
-   Label demo/seeded data clearly.
-   Ensure chart labels, tooltips, legends, empty states, and responsive
    behavior are usable.
-   Avoid misleading percentages when the denominator is zero or data is
    incomplete.

------------------------------------------------------------------------

## 13. Testing and quality gates

Before calling a feature complete, test the relevant behavior.

### Backend

-   Unit tests for priority calculation, validation, authorization
    rules, and duplicate scoring.
-   Integration tests for auth, incident creation, status transitions,
    assignment, evidence, and review endpoints.
-   Test invalid payloads, missing records, forbidden access, provider
    failures, and edge cases.
-   Test geospatial query behavior and coordinate order.

### Frontend

-   Test key forms, validation, loading/error states, protected routes,
    and critical interactions.
-   Verify responsive layouts and keyboard navigation.
-   Verify that API failures are visible and recoverable.
-   Ensure no primary action is a dead end.

### Required checks where configured

-   Lint
-   Type-check
-   Unit/integration tests
-   Production build

Do not claim tests passed unless you actually ran them. If a check
cannot run, state why and what remains unverified.

------------------------------------------------------------------------

## 14. Environment configuration

Create separate `.env.example` files for frontend and backend. Never
place real values in them.

Potential backend variables (adapt to the chosen implementation):

``` env
NODE_ENV=development
PORT=5000
MONGODB_URI=
JWT_SECRET=
JWT_EXPIRES_IN=
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
AI_PROVIDER_API_KEY=
AI_VISION_MODEL=
EMBEDDING_API_KEY=
EMBEDDING_MODEL=
FRONTEND_ORIGIN=http://localhost:5173
```

Potential frontend variables:

``` env
VITE_API_BASE_URL=http://localhost:5000/api
```

Only expose variables prefixed for the frontend build if they are
explicitly safe for public browser access. Never put private API keys in
frontend environment variables.

Validate required backend environment variables at startup and fail with
a clear, safe error message if configuration is missing.

------------------------------------------------------------------------

## 15. Development workflow for the AI agent

Follow this workflow for every task.

### Phase A --- Understand

1.  Read this guide.
2.  Inspect repository tree and git status.
3.  Inspect relevant package files and existing conventions.
4.  Identify implemented, partially implemented, and missing
    functionality.
5.  Ask only essential clarifying questions. Do not ask the developer to
    repeat information already in this guide.

### Phase B --- Plan

1.  State the goal and acceptance criteria.
2.  Identify frontend/backend impact.
3.  List files to create or modify.
4.  Identify data/API changes and migration implications.
5.  Identify security, privacy, and failure-state considerations.
6.  Break work into small implementation steps.

### Phase C --- Implement

1.  Follow existing conventions unless they are demonstrably harmful.
2.  Make the smallest coherent change that satisfies the task.
3.  Keep frontend and backend responsibilities separate.
4.  Add validation, authorization, loading/error states, and tests as
    appropriate.
5.  Do not add unrelated features or speculative dependencies.

### Phase D --- Verify

1.  Run relevant tests, lint, type-check, and build.
2.  Inspect the diff for accidental changes, secrets, debug code, and
    dead code.
3.  Confirm the feature works across its real frontend/API/backend path.
4.  Report any unverified behavior or known limitation.

### Phase E --- Report

At the end of each task, provide: - What was implemented - Important
files created/modified - API or data model changes - Commands/checks run
and their actual results - Required environment variables or setup
steps - Known limitations and next recommended task

Do not dump the entire codebase into the response. Summarize changes
precisely.

------------------------------------------------------------------------

## 16. Hackathon MVP priorities

The product blueprint describes a 72-hour roadmap. Prioritize a coherent
end-to-end demo over a large number of disconnected screens.

### Must-have demo scope

1.  Citizen submits an issue with image, description, and map location.
2.  AI returns structured category, severity suggestion, and
    explanation.
3.  Nearby similar reports can be surfaced as possible duplicates for
    admin review.
4.  Priority score and rationale appear in the admin dashboard.
5.  Admin reviews, assigns, and updates an incident.
6.  Dashboard map and core analytics work with seeded data.

### Suggested build sequence

-   **Foundation:** repository, frontend/backend apps, database
    connection, environment configuration, theme, and deployment
    skeleton.
-   **Core reporting:** authentication, citizen form, upload, map
    picker, incident creation, list, and detail.
-   **AI analysis:** vision integration, structured output validation,
    persistence, and uncertainty handling.
-   **Duplicate intelligence:** geospatial candidates, category/time
    filtering, embedding similarity, and admin review.
-   **Priority engine:** deterministic score, rationale, filters, and
    audited admin override.
-   **Command center:** KPI cards, map, priority queue, charts, and
    incident review.
-   **Workflow and polish:** assignment, status timeline, resolution
    evidence, responsive behavior, and error states.
-   **Testing and demo:** realistic seed data, end-to-end checks,
    deployment verification, and demo rehearsal.

### Defer unless the MVP is stable

-   Real government department integrations
-   SMS/WhatsApp notifications
-   Native mobile application
-   Complex autonomous multi-agent framework
-   Automatic closure based only on AI
-   Large-scale predictive forecasting and city-wide IoT integration

------------------------------------------------------------------------

## 17. Definition of done

A task is complete only when: - It satisfies the agreed acceptance
criteria. - It follows the repository architecture and this guide. -
Input validation and authorization are correct. - Loading, empty,
success, and failure states are handled where relevant. - No secrets or
sensitive data are exposed. - Relevant tests/checks have been run and
results reported. - No fake functionality or misleading demo data is
presented as live data. - Documentation or environment examples are
updated when needed.

------------------------------------------------------------------------

## 18. First instruction when this file is provided to an AI coding tool

**Do not start coding immediately.**

First: 1. Read this entire guide. 2. Inspect the existing repository
without modifying files. 3. Report the current folder structure and
identify whether the project is empty, partially built, or already
implemented. 4. Compare the current state with the target `frontend/`
and `backend/` separation. 5. Propose a phased implementation plan,
identifying any existing code that should be preserved. 6. List
assumptions, missing credentials/services, and decisions that require
developer input. 7. Wait for approval before any destructive
restructuring or major implementation.

After approval, implement only the first agreed phase. Continue phase by
phase, verifying each one before proceeding.

**Product identity:** CivicPulse AI --- The Intelligence Layer for
Smarter Cities.
