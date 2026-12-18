# CivicPulse AI --- Product Requirements & Experience Specification

> **Document purpose:** This is the product-level source of truth for AI
> coding agents. It explains what CivicPulse AI is, who uses it, what
> each user must be able to do, how the product behaves, what each
> screen must contain, and how completion is verified.
>
> **Relationship to the technical guide:** Read `AI_PROJECT_GUIDE.md`
> for architecture, stack, coding standards, security, testing, and
> agent workflow. Read this document for product behavior and
> experience. If a technical implementation choice is not specified
> here, follow the technical guide and existing repository conventions.
> Do not invent product behavior where this document marks a decision as
> open.

------------------------------------------------------------------------

## 1. Product identity

**Product name:** CivicPulse AI\
**Tagline:** The Intelligence Layer for Smarter Cities.

**Product category:** AI-assisted civic incident reporting,
intelligence, and operations platform.

### Product vision

CivicPulse AI helps communities and city administrators turn
citizen-reported infrastructure and public-service problems into
structured, prioritized, and trackable incidents.

Citizens report problems such as potholes, garbage accumulation, water
leakage, broken streetlights, and sewerage overflow. The platform
analyzes reports, identifies possible duplicates, calculates operational
priority, and gives administrators a citywide view of recurring
problems.

CivicPulse AI is not merely a complaint-submission form. Its central
value is the intelligence layer that helps administrators understand: -
What is happening? - Where is it happening? - Which reports may refer to
the same underlying incident? - Which issues may need attention first? -
What action has been taken, and is there evidence of resolution?

### Product promise

Turn photos, descriptions, and locations into structured civic
intelligence that authorized staff can review, prioritize, assign, and
track.

### Product principles

1.  **Citizen-first reporting:** submitting a report should be
    straightforward and understandable.
2.  **Evidence-led intelligence:** AI suggestions must be linked to
    available image/text evidence and show uncertainty.
3.  **Human accountability:** administrators make consequential
    decisions such as duplicate confirmation, priority override, and
    closure verification.
4.  **Transparent prioritization:** show the score and the factors
    behind it.
5.  **Traceable operations:** important changes must appear in an event
    history.
6.  **Privacy by design:** public-facing views must not expose citizens'
    private contact details or precise private information.
7.  **Operational clarity:** staff should quickly understand what needs
    attention and what action is available to them.

------------------------------------------------------------------------

## 2. Product scope and boundaries

### In scope for the core product

-   Citizen account registration and login.
-   Citizen issue reporting with description, image evidence, and map
    location.
-   Category selection and AI category suggestion.
-   AI-assisted image and text analysis.
-   Suggested visual severity, visible evidence, explanation, and
    uncertainty.
-   Nearby candidate incident search and semantic duplicate suggestions.
-   Administrator review of possible duplicates.
-   Deterministic priority scoring with transparent factors and
    rationale.
-   Administrator priority override with reason and audit record.
-   Incident assignment to a department or officer.
-   Incident status changes and status timeline.
-   Officer progress updates and resolution evidence submission.
-   Administrator verification of resolution evidence.
-   Citizen-facing report tracking.
-   Admin command center with map, KPIs, priority queue, filters, and
    charts.
-   Analytics for categories, statuses, trends, hotspots, recurring
    issues, and resolution times.

### Explicitly deferred unless separately approved

-   Real government department integrations.
-   SMS or WhatsApp notifications.
-   Native mobile application.
-   Complex autonomous multi-agent framework.
-   Automatic incident closure based only on AI.
-   Large-scale predictive forecasting.
-   City-wide IoT integration.

Do not silently add deferred capabilities to the MVP.

------------------------------------------------------------------------

## 3. Users, roles, and permissions

### 3.1 Citizen

**Primary goal:** Report a civic issue and understand what happens next.

A citizen should be able to: - Register and log in. - Submit a report
with title/description, category, photo(s), and map pin. - Review and
confirm the selected map location before submission. - See a report
reference number after successful submission. - View their own reports
and permitted details. - Track the status timeline. - See appropriate
progress updates and resolution information. - Use a reopen or
request-review option where the product workflow allows it.

A citizen must not be able to: - View another citizen's private report
details. - Assign incidents to departments or officers. - Approve AI
analysis or duplicate matches. - Override operational priority. - Verify
their own report as officially resolved.

### 3.2 City administrator

**Primary goal:** Understand citywide incident activity and coordinate
an accountable response.

An administrator should be able to: - View the command center. - Search,
filter, and inspect incidents. - Review original report evidence and AI
suggestions. - See AI confidence/uncertainty and human-review flags. -
Inspect possible duplicate candidates and their match explanations. -
Confirm or reject a duplicate suggestion. - View priority score, tier,
factors, and rationale. - Override priority with a required reason. -
Assign incidents to a department and/or officer. - Update incident
status according to permitted transitions. - Review officer-submitted
resolution evidence. - Approve closure or request further work. -
Inspect the event/audit history. - View city analytics and geographic
hotspots.

### 3.3 Department officer

**Primary goal:** Process assigned work and provide verifiable progress.

An officer should be able to: - View incidents assigned to them or their
authorized department. - Open incident details and inspect available
evidence. - Update progress/status where permitted. - Add progress
notes. - Submit a resolution note and after-photo. - See whether
evidence is awaiting administrator review or has been accepted/rejected.

An officer must not be able to: - Access unrelated departments'
restricted work. - Change AI output as if it were an
administrator-approved fact. - Override priority unless explicitly
granted a separate permission. - Approve their own resolution evidence
as final closure.

### Authorization rule

The backend is the authority for permissions. Frontend route guards and
hidden buttons are usability measures only; they never replace
server-side authorization and ownership checks.

------------------------------------------------------------------------

## 4. Core domain concepts

### 4.1 Report versus incident

A citizen submission is a report. Multiple reports may describe the same
underlying real-world issue. The product must preserve original
submissions and allow authorized administrators to group or associate
likely duplicates.

Do not discard a citizen's original report when it is associated with
another incident.

### 4.2 AI suggestion versus confirmed value

AI-generated category, severity, visible evidence, and explanation are
suggestions. Store them as AI analysis, distinct from user-confirmed or
administrator-reviewed values.

The interface must visually label AI-generated content as a suggestion
and show uncertainty where available.

### 4.3 Priority score versus emergency determination

The priority score is operational decision support. It is not a
validated safety assessment, an emergency-service classification, or a
guarantee of response time.

Always show the factors and explanatory rationale. Administrators retain
authority to override it with an audit record.

### 4.4 Status versus event history

The incident has a current status. Important changes create historical
events showing the action, actor, previous value, new value, note, and
time.

The current status must not erase the history of how the incident
reached that state.

------------------------------------------------------------------------

## 5. Main end-to-end product journeys

### Journey A --- Citizen submits a report

1.  Citizen opens the report-issue experience.
2.  Citizen selects or confirms an issue category.
3.  Citizen enters a clear description.
4.  Citizen uploads one or more relevant photos.
5.  Citizen selects a location on the map and confirms the pin.
6.  The interface validates required fields and file constraints.
7.  Citizen submits the report.
8.  Backend creates the report/incident record and returns a reference
    identifier.
9.  AI analysis is initiated according to the backend workflow.
10. Citizen sees a submission confirmation and can open the report
    tracking page.
11. The report detail page shows the current status and available
    progress updates.

**Required UX:** clear validation, upload progress, map confirmation,
submission loading state, recoverable failure state, and a success state
with reference number. Never display success before the backend confirms
creation.

### Journey B --- AI analyzes an incident

1.  Backend supplies the incident description and eligible image
    evidence to the configured multimodal model.
2.  Model returns structured suggestions.
3.  Backend validates the response against a schema.
4.  Valid suggestions are saved as AI analysis, not silently substituted
    for confirmed data.
5.  Low-confidence, invalid, unclear, or sensitive cases are flagged for
    human review.
6.  Authorized staff can inspect the suggestion, evidence, explanation,
    and uncertainty.
7.  A human review decision is recorded where the workflow requires it.

**Required UX:** analysis pending, analysis completed, needs human
review, and analysis failed/unavailable states. A provider failure must
not erase the citizen's original report.

### Journey C --- Possible duplicate review

1.  A new report is received.
2.  Backend searches nearby candidate incidents using geospatial
    criteria.
3.  Candidates are filtered by configured category and time-window
    rules.
4.  Semantic similarity is evaluated using embeddings where available.
5.  Backend returns possible matches with a score and explanation.
6.  Administrator opens the incident review and compares the original
    reports.
7.  Administrator confirms or rejects the suggestion.
8.  The decision is recorded in the incident history.
9.  If grouped, original submissions remain traceable.

**Required UX:** distinguish "possible match" from "confirmed
duplicate." Show enough context to compare reports, such as
descriptions, categories, dates, approximate locations, and available
evidence, subject to permissions. Do not auto-merge based only on
proximity.

### Journey D --- Priority and assignment

1.  Backend calculates the priority score using the deterministic rules
    engine.
2.  The dashboard displays score, tier, and factor-level rationale.
3.  Administrator reviews the incident.
4.  Administrator may keep the suggested priority or override it.
5.  An override requires a reason and is recorded in the audit history.
6.  Administrator assigns the incident to a department and, where
    applicable, an officer.
7.  Assignment is recorded and the incident becomes visible in the
    authorized work queue.

**Required UX:** make the priority explanation inspectable; make
override and assignment actions explicit; show confirmation and the
resulting assignment/status.

### Journey E --- Officer resolves an issue

1.  Officer opens their assigned work queue.
2.  Officer selects an incident and reviews its details.
3.  Officer updates progress/status where authorized and adds a note.
4.  When work is complete, officer submits a resolution note and
    after-photo.
5.  The incident enters an evidence-review stage or equivalent
    configured state.
6.  Administrator inspects the evidence.
7.  Administrator approves closure or requests further work.
8.  The decision and evidence are retained in the event history.
9.  Citizen sees the appropriate status and resolution update.

**Required UX:** clearly distinguish officer-submitted evidence from
administrator-verified closure. Do not mark an incident resolved merely
because an officer uploaded a photo.

------------------------------------------------------------------------

## 6. Screen-by-screen product specification

The following screens are required product experiences. Reuse shared
layout and components, but do not collapse different user workflows into
one generic page.

### 6.1 Public landing page

**Audience:** unauthenticated visitors and citizens.

**Purpose:** Explain the service and make reporting discoverable.

**Content hierarchy:** 1. Header with product identity and navigation.
2. Hero section with a clear explanation of CivicPulse AI. 3. Primary
CTA: report an issue. 4. Secondary CTA: sign in / access account. 5. How
it works: report → understand → group → prioritize → act → track. 6.
Civic issue categories illustrated with clear labels. 7. Product
capability highlights: AI analysis, possible duplicate detection,
transparent priority, tracking. 8. Impact metrics area only if backed by
real or explicitly labelled demo data. 9. Footer with relevant
navigation and product information.

**Behavior:** - Report CTA routes to the reporting flow or
authentication if required. - Sign-in routes to authentication. - No
fabricated claims about real city deployments, government partnerships,
or live city statistics.

**Acceptance criteria:** - A first-time visitor can understand the
product purpose quickly. - The main reporting action is obvious. -
Layout works on mobile, tablet, and desktop. - Demo metrics are
explicitly labelled as sample/demo data.

### 6.2 Authentication screens

**Audience:** citizens and authorized staff.

**Required experiences:** - Registration. - Login. - Clear validation
and authentication error states. - Role-aware post-login routing.

**Behavior:** - Backend authenticates credentials. - Passwords are never
exposed or stored in plaintext. - Inactive or unauthorized accounts are
handled safely. - The UI must not assume that a role supplied by the
browser is trustworthy.

**Open product decision:** whether public self-registration is limited
to citizens and staff accounts are provisioned by administrators. Do not
invent staff self-registration; ask the developer before implementing
that policy.

### 6.3 Citizen report form

**Audience:** citizen.

**Purpose:** Submit a complete, useful incident report.

**Form sections:**

**A. Issue information** - Issue category selector. - Categories from
the product blueprint: pothole, garbage, water leakage, broken
streetlight, sewerage problem. - Description field with helpful prompt
text. - Allow category suggestion to be confirmed or changed by the
citizen.

**B. Photo evidence** - Upload one or more photos. - Show previews and
remove/retry controls. - Explain accepted file types and size limits
based on backend configuration. - Show upload progress and errors.

**C. Location** - Leaflet map with OpenStreetMap. - Select or move a map
pin. - Show the selected location in an understandable way. - Require
explicit citizen confirmation of the pin. - Do not claim photo metadata
proves location.

**D. Submission** - Review required fields. - Clear submit action. -
Disable duplicate submissions while request is in progress. - Display
server validation errors beside relevant fields where possible.

**States:** - Initial/empty. - Editing. - Invalid fields. - Uploading. -
Submitting. - Submission success. - Recoverable submission failure.

**Acceptance criteria:** - A valid report contains description,
location, and the required evidence/category fields as defined by the
implemented MVP policy. - User can correct a map pin before
submission. - File constraints are visible before upload. - Success
appears only after server confirmation. - User receives a reference
identifier after successful creation.

**Open product decision:** whether photos are mandatory for every
category. The blueprint describes photo evidence as part of reporting
but does not define category-specific exceptions. Ask before adding
exceptions.

### 6.4 Citizen report confirmation and detail

**Audience:** report owner.

**Purpose:** Provide a reliable reference and transparent progress.

**Content:** - Report reference number. - Issue category and
description. - Submitted evidence that the citizen is permitted to
view. - Selected location, with privacy-safe presentation. - Current
status. - Status timeline. - AI analysis summary when available, clearly
labelled as an AI suggestion. - Possible duplicate notice only when
relevant and appropriate to disclose. - Resolution information/evidence
when permitted.

**Behavior:** - Refresh or reload should retrieve persisted state from
the API. - Timeline events are ordered chronologically. - Show
understandable states when AI analysis is pending or unavailable. - Only
the report owner and authorized staff can access private details.

**Acceptance criteria:** - Citizen can identify the report and its
latest status. - Timeline reflects persisted events, not fabricated
frontend state. - Unauthorized users cannot retrieve private report
details.

### 6.5 Admin command center

**Audience:** city administrator.

**Purpose:** Give an operational overview and help staff identify what
needs attention.

**Suggested page layout:**

1.  **Application shell**
    -   Sidebar navigation.
    -   Top bar with page context, user/account menu, and relevant
        global actions.
    -   Main content area.
2.  **Page heading**
    -   Title such as "City Command Center".
    -   Short description of the operational overview.
    -   Date/area filter controls where data supports them.
3.  **KPI summary**
    -   Total incidents.
    -   Unresolved incidents.
    -   High/critical priority incidents.
    -   Incidents by status or another useful operational metric.
    -   Every KPI must be derived from API data and have a clear
        definition.
4.  **Main geographic view**
    -   Incident markers on a Leaflet map.
    -   Filters for category, status, and priority.
    -   Marker selection opens a concise incident summary.
    -   Provide a list alternative.
5.  **Priority queue**
    -   Highest-priority incidents first according to the returned
        score/tier and defined sorting rule.
    -   Show reference, category, location summary, status, priority,
        and age/created time as available.
    -   Clicking a row opens incident review/detail.
6.  **Analytics panels**
    -   Incidents by category.
    -   Incidents by status.
    -   Trend over time or recurring issue view when data is available.

**Behavior:** - Filters must affect the data displayed, not merely
change their own selected value. - KPI totals and charts must use
consistent filter scope. - Loading, empty, and error states must be
designed. - Sample/seed data must be labelled as demo data. - Avoid
unsupported claims of live citywide coverage.

**Acceptance criteria:** - Administrator can identify high-priority work
without opening every incident. - Map, queue, KPI cards, and charts
reflect the same selected filters where applicable. - Each visual has a
clear label and meaningful empty state. - No hardcoded production
analytics.

### 6.6 Incident detail and review

**Audience:** administrator and authorized staff; actions depend on
role.

**Purpose:** Provide one place to understand an incident and take
authorized action.

**Recommended information hierarchy:**

1.  Incident reference and current status.
2.  Category, title, description, reported time, and location summary.
3.  Original citizen images/evidence.
4.  AI analysis panel:
    -   Suggested category.
    -   Suggested visual severity.
    -   Visible evidence.
    -   Explanation.
    -   Confidence/uncertainty.
    -   Human-review indicator.
5.  Possible duplicate panel:
    -   Candidate incidents.
    -   Match score and explanation.
    -   Comparison context.
    -   Confirm/reject controls for authorized administrators.
6.  Priority panel:
    -   Score and tier.
    -   Factor values.
    -   Explanation.
    -   Admin override control with mandatory reason.
7.  Assignment panel:
    -   Department.
    -   Officer, where applicable.
    -   Assignment action.
8.  Status and activity timeline.
9.  Resolution evidence panel when submitted.
10. Audit history.

**Behavior:** - Actions appear only to roles allowed to perform them. -
Server validates every action and current state. - Confirm consequential
actions with clear summaries. - Record review decisions, overrides,
assignments, status changes, and closure decisions. - Do not overwrite
the original AI result when a human makes a decision; retain both.

**Acceptance criteria:** - Staff can distinguish citizen-provided facts,
AI suggestions, and administrator decisions. - Duplicate
confirmation/rejection is explicit and auditable. - Priority override
cannot be submitted without a reason. - Unauthorized actions fail safely
on the backend.

### 6.7 Department officer work queue

**Audience:** department officer.

**Purpose:** Make assigned work easy to inspect and update.

**Content:** - Queue of incidents assigned to the officer or authorized
department. - Useful filters for status and priority. - Incident
reference, category, location summary, priority, and current status. -
Clear indication of overdue/age only if a defined rule exists; do not
invent an SLA.

**Incident work detail:** - Description and citizen evidence. -
Location/map context. - Priority rationale. - Current status and event
history. - Progress note/status update controls. - Resolution note and
after-photo submission.

**Behavior:** - Officers see only authorized assignments. - Progress
changes are persisted and audited. - Resolution evidence submission does
not itself close the incident. - Show evidence review status after
submission.

**Acceptance criteria:** - Officer can find assigned work and submit
progress. - Officer can submit a resolution note and after-photo. -
Unauthorized incidents cannot be accessed by changing a URL or API
identifier.

### 6.8 Analytics page

**Audience:** administrator.

**Purpose:** Understand patterns in civic incidents.

**Blueprint-backed analytics:** - Issue trends. -
Neighborhood/geographic hotspots. - Recurring incidents. -
Resolution-time summaries. - Category and status distributions. - Date
and area filters.

**Behavior:** - All metrics must be computed from real API responses or
clearly labelled seeded demo data. - Explain date ranges and filter
scope. - Handle missing or insufficient data without misleading
charts. - Do not present correlation as causation or the priority score
as a safety assessment.

**Acceptance criteria:** - Each chart has a meaningful title, labels,
and appropriate empty state. - Filters update relevant analytics. -
Metric definitions are consistent with dashboard totals.

------------------------------------------------------------------------

## 7. Status lifecycle and operational rules

The product blueprint lists these statuses: - Submitted - Under review -
Assigned - In progress - Resolved - Rejected

The blueprint also requires resolution evidence review, and supports
reopening or requesting review. The exact state machine and transition
permissions are not fully prescribed.

### Required behavior

-   Every status change creates an incident event.
-   Record actor, timestamp, previous status, new status, and note where
    applicable.
-   Only authorized roles can perform transitions.
-   A citizen cannot set an incident to resolved.
-   Officer evidence submission must be distinguishable from
    administrator-confirmed closure.
-   Reopen/request-review must preserve the previous history.

### State-machine decision required

Before implementing final transition rules, propose a transition table
for developer approval. In particular, define how "resolution evidence
submitted", "awaiting verification", "rejected", and "reopened" map to
the blueprint's status list or whether additional explicit statuses are
needed. Do not silently invent final workflow states.

------------------------------------------------------------------------

## 8. Priority intelligence --- product behavior

Use the deterministic formula defined in the technical guide:

`Priority = 0.30S + 0.25A + 0.20L + 0.15T + 0.10R`

Where: - S = severity - A = estimated affected population/impact - L =
sensitive-location proximity - T = time unresolved - R = recurrence

Each factor is normalized to 0--100. The weights are prototype
assumptions, configurable and subject to testing.

### What the user sees

-   Overall numeric score.
-   Priority tier: low, medium, high, or critical.
-   Factor-level values where available.
-   Human-readable rationale.
-   Missing/unknown input indication where applicable.
-   Whether an administrator has overridden the calculated result.

### Interaction rules

-   AI may explain the rationale but cannot decide the numeric score.
-   Missing factors must not be fabricated.
-   Administrator override requires a reason.
-   Preserve the original calculated score and the override record for
    auditability.
-   Avoid wording that implies a validated safety rating or guaranteed
    response time.

**Open decision:** exact tier thresholds and handling of missing factor
values must be configured and approved. Do not invent thresholds as if
they came from the product blueprint.

------------------------------------------------------------------------

## 9. Duplicate intelligence --- product behavior

### What the user sees

For each possible candidate: - Incident reference. - Category. -
Description excerpt. - Reported time. - Privacy-safe location
context/distance where permitted. - Similarity/match score. - Short
explanation of why it was suggested. - Review state (pending, confirmed,
rejected) where applicable.

### Rules

-   Geospatial proximity identifies candidates, not confirmed
    duplicates.
-   Category and time-window filtering should reduce irrelevant
    candidates.
-   Embedding similarity contributes semantic evidence.
-   Administrator confirmation is required before grouping/merging.
-   Preserve the original report records and event history.
-   Make thresholds and radius configurable.
-   If embeddings or AI services fail, report that matching is
    unavailable or partial; do not imply no duplicates exist.

**Open decision:** radius, time window, score thresholds, and whether
grouping uses a canonical incident or a duplicate-group identifier
require implementation configuration and developer approval.

------------------------------------------------------------------------

## 10. Visual design and interaction direction

### Desired experience

A polished, trustworthy civic operations product. It should feel like a
serious city-service platform used by citizens and operational
teams---not a generic admin template, AI chatbot, or decorative
hackathon landing page.

### Design principles

-   Clear information hierarchy.
-   Restrained, consistent color palette.
-   Strong readability and accessible contrast.
-   Consistent spacing and typography.
-   Consistent button, input, card, table, badge, dialog, and navigation
    patterns.
-   Use status and priority colors consistently, with text labels and
    icons so color is never the only signal.
-   Maps and charts should support decisions, not dominate the screen.
-   Keep citizen flows simple and mobile-friendly.
-   Keep admin screens information-rich but organized.
-   Use realistic civic incident content in seed/demo data.
-   Use subtle motion only when it helps feedback or orientation.

### Design system must be established before broad screen implementation

The AI agent must first propose: - Brand color tokens and semantic
status/priority tokens. - Typography scale. - Spacing scale. - Border
radius and elevation rules. - Button variants and sizes. - Form field
styles and validation states. - Card, table, dialog, dropdown, tabs, and
badge patterns. - Sidebar/topbar behavior. - Responsive breakpoints and
layout rules. - Icon style.

Do not pick arbitrary styling separately on every page. Implement shared
tokens and reusable components.

### Visual design review

Before implementing all screens, create a small design foundation and
representative page layouts for: 1. Public landing page. 2. Citizen
report form. 3. Admin command center. 4. Incident detail/review.

Review these for consistency, responsive behavior, and usability before
expanding the rest of the product.

**Important:** The supplied blueprint specifies the product screens and
technologies, but it does not prescribe an exact brand palette, font
family, logo artwork, or pixel-perfect visual reference. Propose a
coherent visual direction and ask for approval before treating
subjective brand choices as final.

------------------------------------------------------------------------

## 11. Content and data presentation rules

-   Use the product name "CivicPulse AI" and tagline consistently.
-   Use plain, direct language for citizens; use operational terminology
    for administrators and officers.
-   Clearly distinguish "AI suggested" from "administrator confirmed".
-   Explain uncertainty rather than hiding it.
-   Use consistent category names throughout forms, filters, charts, and
    detail pages.
-   Use consistent status and priority labels.
-   Display dates/times in a consistent, user-understandable format.
-   Never display internal database identifiers as the primary
    user-facing reference.
-   Do not fabricate government endorsement, service-level guarantees,
    live city coverage, or real impact statistics.
-   Seed data must be marked as demo/sample data.

------------------------------------------------------------------------

## 12. Product-level non-functional requirements

### Accessibility

-   Keyboard-operable navigation and controls.
-   Visible focus indicators.
-   Proper labels and accessible names.
-   Sufficient contrast.
-   Useful validation messages.
-   Do not rely only on color or map interaction to convey information.

### Responsive design

-   Citizen reporting and tracking must work well on mobile.
-   Admin command center must be effective on desktop and adapt to
    smaller screens.
-   Officer work queue must remain usable on mobile/tablet.
-   Prevent accidental horizontal overflow.

### Reliability

-   A failed AI request must not destroy a submitted report.
-   A failed image upload must provide a clear retry path.
-   A failed status update must not show a false success state.
-   Dashboard errors must not be disguised as zero incidents.
-   Handle empty datasets and partial AI results explicitly.

### Privacy

-   Public maps and views must not expose citizen contact details or
    unnecessary precise private information.
-   Verify report ownership and staff permissions on the backend.
-   Do not infer a person's identity or exact location from a photo.
-   Store and display only information needed for the product workflow.

------------------------------------------------------------------------

## 13. Product acceptance checklist

The MVP is product-complete only when the following end-to-end outcomes
work:

### Citizen

-   [ ] Citizen can authenticate according to the approved account
    policy.
-   [ ] Citizen can submit a civic report with description, photo
    evidence, and confirmed map location.
-   [ ] Successful submission returns a reference number.
-   [ ] Citizen can view their own report and status timeline.
-   [ ] Citizen cannot access another user's private report.

### AI and intelligence

-   [ ] AI produces schema-validated category/severity/evidence
    suggestions when provider service is available.
-   [ ] AI uncertainty and human-review cases are visible.
-   [ ] AI failure does not prevent the original report from being
    retained.
-   [ ] Nearby similar reports can be surfaced as possible duplicates.
-   [ ] Duplicate suggestions require administrator review.
-   [ ] Priority score is deterministic and its rationale is visible.
-   [ ] Priority override requires a reason and creates an audit event.

### Operations

-   [ ] Administrator can inspect, assign, and update an incident.
-   [ ] Officer can see authorized assigned work and submit progress.
-   [ ] Officer can submit resolution note and after-photo.
-   [ ] Administrator can review resolution evidence before final
    closure.
-   [ ] Important actions appear in event history.

### Command center and analytics

-   [ ] Dashboard KPIs are backed by API data or labelled demo data.
-   [ ] Map markers represent persisted incidents.
-   [ ] Filters update the displayed records.
-   [ ] Priority queue reflects the defined sorting rule.
-   [ ] Category/status charts and analytics have loading, empty, and
    error states.

### Product quality

-   [ ] Responsive layouts work on mobile, tablet, and desktop.
-   [ ] Primary actions work; no dead buttons.
-   [ ] Citizen, administrator, and officer experiences are
    role-appropriate.
-   [ ] No fabricated live metrics, endorsements, or resolution claims.
-   [ ] Accessibility and privacy requirements are respected.

------------------------------------------------------------------------

## 14. Open product decisions --- ask before assuming

The source blueprint does not fully define the following. Decisions
approved in Phase 1 are recorded below; remaining open items must be
confirmed with the developer at the appropriate implementation stage
instead of silently deciding:

1.  **City/country context, default map center, and geographic boundary
    (Phase 1 Decision):** Kept **configurable via environment/config**
    (`DEFAULT_CITY_NAME`, `DEFAULT_MAP_CENTER_LAT`,
    `DEFAULT_MAP_CENTER_LNG`, `DEFAULT_MAP_ZOOM`, and optional bounding
    box). Do not hardcode a specific city across the codebase; final
    target city selection is deferred.
2.  **Visual design direction (Phase 1 Decision — initial foundation
    approved):** Off-white/slate surfaces (`#F8FAFC` / `#FFFFFF`), deep
    civic navy primary (`#0F2942`), restrained teal/cyan accent
    (`#0D9488`), consistent semantic status/priority colors paired with
    icons and text labels, `Inter` / `Plus Jakarta Sans` UI typography,
    `JetBrains Mono` for reference IDs and priority scores, and
    `Lucide` icons. Representative UI layouts require developer review
    before full screen expansion.
3.  **Account provisioning policy (Phase 1 Decision):** Public
    self-registration (`POST /api/auth/register`) is **restricted to
    Citizens only**. Administrator and Department Officer accounts are
    provisioned via environment-configured seed data (no hardcoded
    credentials; no public admin/officer registration).
4.  *(Open for Phase 2)* Whether photos are mandatory for every incident
    category.
5.  *(Open for Phase 2–4)* Exact incident status transition table and
    resolution verification states.
6.  *(Open for Phase 4)* Priority tier thresholds and missing-factor
    calculation policy.
7.  *(Open for Phase 3)* Duplicate search radius, time window, and
    matching thresholds.
8.  *(Open for Phase 2–4)* Final department list, supported categories,
    and assignment policy.
9.  *(Open for Phase 2)* Whether citizens can add comments or only submit
    an initial report and track progress.
10. *(Deferred)* Notification channels and notification rules.
11. *(Open)* Data retention and deletion policy.
12. *(Open)* Production map provider configuration and any API usage
    constraints.

Do not ask all questions at once if they are not needed yet. Ask the
smallest number of questions required for the current phase.

------------------------------------------------------------------------

## 15. Instructions to the AI coding agent

When this file is added to the repository:

1.  Read `AI_PROJECT_GUIDE.md` and this `PRODUCT_REQUIREMENTS.md`
    completely.
2.  Inspect the current repository and compare it against both
    documents.
3.  Create a product coverage matrix: requirement, current state,
    missing work, affected screen/API, and priority.
4.  Identify ambiguities from Section 14 that block the first
    implementation phase.
5.  Propose a phased plan that delivers working end-to-end journeys, not
    disconnected mock screens.
6.  Before broad UI implementation, propose the design system and
    representative screen layouts for approval.
7.  Preserve existing working code and data.
8.  Do not fabricate functionality, metrics, or product decisions.
9.  Implement in small increments and verify each increment.
10. Keep both documents updated if the developer approves a material
    product or architecture change.

### First response expected from the agent

Do not start coding. Return: - A concise summary of CivicPulse AI in
your own words. - The three user roles and their main jobs. - The seven
main screens and their purpose. - The core end-to-end workflows. - The
current repository assessment. - A requirement coverage matrix. - Any
decisions that block the first phase. - A proposed Phase 1 plan.

Wait for developer approval before restructuring or implementing.

------------------------------------------------------------------------

**Product identity:** CivicPulse AI --- The Intelligence Layer for
Smarter Cities.\
**Primary product outcome:** Convert citizen reports into reviewable,
explainable, prioritized, assigned, and trackable civic incidents.
