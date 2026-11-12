# SENTINEL — Security Command Center

A defensive security monitoring and incident management front end: executive overview, threat intelligence, network topology, event explorer, incident management, vulnerability overview, analytics and settings.

> **Everything in this app is simulated.** It makes no network requests, scans nothing, collects no credentials and contacts no external host. External IP addresses come from the RFC 5737 documentation ranges (which are never routed on the internet), vulnerability identifiers use a `SIM-` prefix and are not real CVE numbers, and analysts are fictional. Every panel carries a "Simulated" tag naming the file its numbers come from.

> **About "AI".** There is no AI model in this build. The "Sentinel Brief" on the overview is a rule-based summary (`src/lib/brief.ts`) and says so in the UI. It is written as a seam: a model-backed service can return the same `BriefItem[]` later.

![Overview](docs/screenshots/desktop-overview.png)

| | |
|---|---|
| ![Network topology](docs/screenshots/desktop-topology.png) | ![Incident detail](docs/screenshots/desktop-incident-detail.png) |
| ![Analytics](docs/screenshots/desktop-analytics.png) | ![Threat intelligence](docs/screenshots/desktop-threat-intel.png) |

All 25 captures (desktop and mobile, plus loading, empty and error states) are in [`docs/screenshots/`](docs/screenshots). The 30-second demo storyboard is in [`docs/STORYBOARD.md`](docs/STORYBOARD.md).

## Run locally

Requires Node.js 20 or newer.

```bash
cd sentinel
npm install
npm run dev        # http://localhost:5173
```

Other commands:

| Command | What it does |
|---|---|
| `npm test` | Runs the Vitest suite (22 tests) |
| `npm run typecheck` | Strict TypeScript check |
| `npm run build` | Type-checks, then builds to `dist/` |
| `npm run preview` | Serves the production build on http://localhost:4173 |
| `npm run screenshots` | Browser smoke check plus screenshots. Needs the preview server running and Playwright with Chromium (`npm i -D playwright && npx playwright install chromium`) |

No environment variables or backend are needed.

## Modules

| Screen | Route | What you can do |
|---|---|---|
| Overview | `#/` | Total events, critical alerts, active incidents and system health with change against the previous period; severity trend; rule-based brief; latest high-severity events |
| Threat intel | `#/threats` | Simulated IP reputation table with search, category and severity filters, sortable columns and expandable rows; origin-by-country and severity distributions |
| Network | `#/topology` | SVG topology of 23 nodes in 7 zones; select by click or keyboard, highlight neighbours, filter by status, inspect connections and recent events per asset |
| Events | `#/events` | Search, severity chips, category and action filters, sortable columns, pagination, detail drawer, "Create incident" from an event |
| Incidents | `#/incidents` | Status tabs with counts, search, priority and owner filters, sorting; detail drawer to change status, priority and owner, add notes and read the timeline; create new incidents |
| Vulnerabilities | `#/vulnerabilities` | Mock CVE-style records with search, status and severity filters, sorting, past-due flags and expandable remediation detail |
| Analytics | `#/analytics` | Tabs for volume and timing (stacked bars, day-by-hour heatmap), breakdown (category, asset, action) and response (MTTR trend, incidents by status) |
| Settings | `#/settings` | Surface (navy or graphite), table density, reduced motion, default time range, page size, acting analyst, failure simulation, reset controls, data source list |

The time-range selector (1H, 24H, 7D, 30D) in the header drives Overview, Threat intel, Network, Events and Analytics. It is hidden on screens it does not affect.

## Architecture

```
UI (features/*)  ──►  hooks/useApiQuery  ──►  api/SentinelApi (contract.ts)
                      state/* contexts          │
                                                ├── mockClient.ts   ← today: simulated data + localStorage
                                                └── httpClient.ts   ← later: fetch → FastAPI → PostgreSQL
```

```
src/
  types/        Domain types; shaped like API responses (ISO timestamps, plain JSON)
  data/         Simulated datasets, one file each, generated from fixed seeds
    events.ts · threatIntel.ts · incidents.ts · vulnerabilities.ts · topology.ts · reference.ts · seed.ts
  api/          contract.ts (the SentinelApi interface + REST mapping), mockClient.ts, index.ts
  lib/          Pure logic: incident transitions, time bucketing, formatting, storage, brief rules
  state/        AppContext (preferences, refresh), IncidentsContext (incident queue)
  hooks/        useApiQuery (loading / success / error / refetch)
  components/   layout/AppShell · ui/primitives + states · charts/
  features/     One folder per screen
  test/         Vitest + Testing Library
```

Design decisions worth knowing:

- **One data seam.** Screens call `api.*` and never import an event, incident, intel or vulnerability dataset. Swapping to a real backend means writing `httpClient` against the same interface and changing one export in `src/api/index.ts`. (Static lookup tables such as country names and the asset list for the new-incident form are imported directly.)
- **Incident rules are pure functions.** `src/lib/incidents.ts` makes every status, priority, owner or note change append a timeline entry, so the audit trail cannot drift from state. A backend should enforce the same rules; the functions port directly.
- **SVG, not Three.js, for topology.** At this node count SVG is sharper, accessible (each node is a focusable button) and adds no bundle weight. Revisit if the graph grows past a few hundred nodes.
- **Recharts for time series, plain HTML for ranked bars.** Ranked bars are simple enough that HTML is crisper and more accessible than a chart library.
- **Severity colour is never the only signal.** Every severity mark has a text label; the same five colours mean the same thing on every screen.
- **Persistence.** Preferences live in `localStorage` under `sentinel:prefs:v1`; incidents under `sentinel:incidents:v1` (written only once you change something). Keys are versioned for future migrations.
- **States.** Every data panel renders loading skeletons, an empty state and an error state with retry. Turn on **Settings → Simulate API failure** to see the error states.

### Moving to FastAPI and PostgreSQL

`src/api/contract.ts` lists a suggested endpoint for each method. Suggested tables, matching `src/types/index.ts`:

| Table | Key columns |
|---|---|
| `security_events` | `id`, `timestamp` (indexed), `severity`, `category`, `source_ip` (inet), `destination_asset_id`, `action`, `rule`, `sensor` |
| `threat_indicators` | `ip` (inet, PK), `risk_score`, `category`, `feed`, `tags` (text[]), `first_seen` |
| `incidents` | `id`, `title`, `summary`, `status`, `priority`, `severity`, `owner_id`, `created_at`, `updated_at` |
| `incident_timeline`, `incident_notes` | `incident_id` FK, `at`, `actor`, `kind` / `body` |
| `vulnerabilities` | `id`, `asset_id`, `score`, `status`, `published_at`, `due_at` |
| `assets`, `asset_links` | topology nodes and edges |

What must change when the backend arrives: move event search, filtering, sorting and pagination server-side (the UI currently filters the fetched range in memory); replace the whole-list `saveIncidents` with per-incident `POST`/`PATCH`; add authentication and derive the acting analyst from the session rather than a setting.

## Tests

`npm test` runs 22 tests:

- **Data safety:** every indicator and event source address is in a documentation or private range; no vulnerability uses a real CVE identifier.
- **Logic:** time bucketing counts every event once; incident transitions append timeline entries and never mutate input; the brief flags unowned P1/P2 incidents.
- **Interactions (full app, real providers):** overview metrics and time-range persistence; event search, severity filter, sort, empty state and clear; escalating an event to an incident; changing incident status and adding a note with persistence; status tabs; new-incident validation; reload restoring saved incidents; topology node selection; error state and recovery.

## What was verified, and what was not

Verified by running the production build in headless Chromium: all 8 screens at 1440 px and 390 px with no console errors, no external requests and no horizontal page scroll; overview at 820 px; incident edits and settings surviving a reload; Escape closing the drawer; keyboard selection of a topology node; status filter on the map; reset of demo incidents; the 1H range on Overview and Events; loading and error states.

Not verified: Firefox and Safari; screen readers; a full keyboard-only pass of every screen; colour contrast by measurement (text sizes and colours were chosen for contrast but not audited); performance with datasets larger than the 9,000 simulated events.

## Limitations

- No backend, authentication, roles or multi-user sync. Incidents exist only in the browser that created them.
- No real data: no log ingestion, no threat feeds, no scanner, no AI model.
- Data is static relative to page load. "Refresh" re-requests the same simulated dataset; nothing streams.
- The mean-time-to-resolve chart is a fixed 12-week series and ignores the time-range selector (labelled as such).
- Country distribution is decorative demo data. Documentation-range addresses have no geography.
- The mobile topology map scrolls sideways rather than reflowing.
- The JavaScript bundle is about 700 kB (200 kB gzipped) in one chunk; routes are not code-split.
- Dark surfaces only (navy and graphite). There is no light theme.
- Event filtering runs in memory, which will not scale to production volumes.

## Future production integrations

Each needs authorisation from the system owner and belongs behind the backend, not in the browser.

- **Event sources:** SIEM or log pipeline (OpenSearch, Splunk, Microsoft Sentinel) via the FastAPI service, with server-side search and cursor pagination.
- **Threat intelligence:** licensed or open feeds (MISP, AbuseIPDB, commercial TI) with source and timestamp shown on every reputation claim.
- **Vulnerabilities:** scanner exports (Tenable, Qualys, Trivy) joined to NVD/CVE data and a real asset inventory.
- **Topology:** CMDB or network discovery data, read-only.
- **Incidents:** ticketing and paging (Jira, ServiceNow, PagerDuty), with audit logging.
- **Identity:** OIDC single sign-on and role-based access control.
- **Live updates:** WebSocket or server-sent events for new events and incident changes.
- **AI assistance:** a model-backed brief and incident summariser behind `buildBrief`'s interface, with outputs labelled as generated and linked to the evidence they cite.
