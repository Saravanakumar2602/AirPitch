# AirPitch — Project Plan (Phase 0)

- **Project**: AirPitch (*Better air. Better play.*)
- **Team**: Team Kyro (2 members)
- **Hackathon**: Winter Hacks — Bharat Builds Tour × AWS Builder Center
- **Timeline**: December 18, 2026 – December 20, 2026 (2-day sprint)

---

## 1. Problem Statement Analysis

**Official Prompt — Clear Air Window:**
> Help a campus cricket captain pick a time and ground for practice during a spell of winter smog. Compare nearby air-quality readings and show when each station last reported.
>
> The hard part: Making a useful comparison when one ground has a station next door and another has only a distant reading from hours ago.

### Core Insight
A raw AQI comparison is misleading when spatial representativeness and temporal freshness differ drastically:
- **Ground A**: AQI 85, station 300 m away, reported 10 minutes ago → **High confidence** (local, fresh).
- **Ground B**: AQI 62, station 8 km away, reported 4 hours ago → **Low confidence** (distant, stale).

AirPitch solves this by treating **Air Quality Severity** and **Data Confidence** as two independent dimensions, surfacing uncertainty explicitly, and explaining *why* a ground is or isn't recommended.

---

## 2. Requirements

### Functional Requirements
1. **Ground Management**: Select from pre-seeded campus/city cricket grounds or add custom grounds (name + lat/lng), compare multiple grounds simultaneously, and view grounds + stations on an interactive map.
2. **Air Quality Data Acquisition**:
   - Ingest near-real-time station measurements (PM2.5, PM10, and other available pollutants) from OpenAQ v3 on a schedule.
   - Preserve original UTC observation timestamps and compute reading age.
   - Handle missing, outdated, or unavailable station readings without fabricating values.
   - Retrieve hourly model forecasts from Open-Meteo and label them clearly as model-generated forecasts.
3. **Data Confidence Engine**:
   - Compute Haversine distance from each ground to nearby stations.
   - Compute heuristic confidence score $C \in [0, 100]$ using configurable weights and decay constants.
   - Evaluate multiple nearby stations when available, detect conflicting readings (e.g., high AQI spread across nearby stations), and reduce/flag confidence accordingly.
   - Never interpret low confidence as low pollution.
4. **Ground Recommendation Engine**:
   - Calculate US EPA AQI from pollutant concentrations using documented breakpoints.
   - Rank grounds using transparent rules combining AQI category and confidence tier.
   - Refuse to recommend grounds when evidence is insufficient (e.g., no station within max radius or critically stale/missing data).
   - Never describe Unhealthy / Very Unhealthy / Hazardous air as safe even when confidence is 100.
   - Provide plain-English explanations and US EPA health advisories.
5. **Practice Window Intelligence**:
   - Display hourly forecast chart (e.g., next 24–48 hours) clearly distinguished from measured observations.
   - Allow captain to select practice duration (e.g., 1h, 2h, 3h) and find the lowest-AQI contiguous window.
   - Recommend postponing or moving indoors when forecasted AQI exceeds safe thresholds.
6. **Demo Mode**: Clearly labelled deterministic fallback mode when external APIs or keys are unavailable.

### Non-Functional Requirements
- **Strict TypeScript** across frontend, backend, and shared types; Zod validation on all external API and user inputs.
- **UTC internally, local time in UI**: All timestamps stored/transmitted as ISO-8601 UTC; formatted to user's local timezone in the browser.
- **Cost-conscious AWS**: Serverless pay-per-request (Lambda, HTTP API Gateway, DynamoDB On-Demand, EventBridge Scheduler, Amplify); no always-on EC2/RDS.
- **Security**: Least-privilege IAM roles, API keys in environment variables/SSM/Secrets, never exposed in frontend bundle.
- **Accessibility & UX**: Clean light-mode analytical UI (white/slate, teal/emerald accent, semantic AQI colors), responsive desktop & mobile layouts, keyboard-accessible controls, clear loading/empty/error states.

---

## 3. Finalized MVP Scope

### In Scope (MVP)
- 4–6 pre-seeded realistic cricket grounds (e.g., Delhi/NCR or Bengaluru campus grounds with varying station proximity) + ability to add custom ground coordinates.
- Scheduled ingestion Lambda (OpenAQ v3 + Open-Meteo) storing normalized observations & forecasts in DynamoDB (with local in-memory/mock repository support for offline dev).
- Confidence Engine + US EPA AQI Calculator + Ground Recommendation Engine + Practice Window Finder in `backend/src/engines/`.
- REST API via API Gateway + Lambda (`GET /health`, `GET /grounds`, `POST /grounds`, `GET /recommendations`, `GET /grounds/:id/forecast`, `POST /ingest`).
- React dashboard: Ground comparison cards, Confidence & AQI badges, Interactive Leaflet map (grounds + station markers + distance lines), Recharts hourly forecast chart with best practice window highlight, Practice duration selector, Demo mode banner.
- Vitest unit & integration test suite.

### Out of Scope (Post-Hackathon)
- User authentication / multi-tenant accounts (captain sessions use local state or shared ground list).
- Push notifications / SMS alerts.
- Historical multi-month analytics or ML-based bias correction.
- Paid Open-Meteo commercial tier or custom sensor hardware integration.

---

## 4. Technical Risks & External API Dependencies

| Risk / Dependency | Verified Details / Impact | Mitigation |
| --- | --- | --- |
| **OpenAQ API v3 Auth & Rate Limits** | Requires `X-API-Key` header (`x-ratelimit-*` headers returned; `429` on exceed). | Scheduled EventBridge ingestion (e.g., every 15–30 min) instead of per-request fetching; exponential backoff & timeout (5s). |
| **OpenAQ Payload Structure** | Returns raw pollutant concentrations (`pm25`, `pm10` in µg/m³), not US AQI; `latest` is chronological last sensor value. | Implement documented US EPA AQI breakpoint calculator; preserve `datetime.utc` and compute age explicitly. |
| **Open-Meteo Air Quality API** | Free non-commercial endpoint (`api.open-meteo.com/v1/air-quality`), 5,000 req/hr, 10k/day; CAMS model data. | Cache in DynamoDB per ground; label all forecast data as *Model Forecast (Open-Meteo CAMS)*; include attribution. |
| **Sparse / Offline Stations in Winter Smog** | Real stations may have gaps or stale timestamps (>4h). | Core feature! Surface missing/stale states explicitly and lower confidence rather than hiding or interpolating. |
| **AWS Cost & Deployment Time** | Deploying Amplify + SAM late in hackathon risks last-minute IAM/CORS issues. | Build with clean repository abstraction so local dev works 100% offline/mocked; deploy SAM stack early in Phase 5. |

---

## 5. Two-Day Implementation Plan & Team Division

**Team Members:**
- **Member A (Backend & Cloud Lead)**: AWS SAM infrastructure, DynamoDB schema, OpenAQ/Open-Meteo providers, Confidence & Recommendation engines, API Lambda handlers, backend Vitest tests.
- **Member B (Frontend & UX Lead)**: Vite + React + Tailwind + shadcn/ui setup, Ground management UI, Comparison cards, React Leaflet map, Recharts hourly practice window chart, API client & states, AWS Amplify deployment.

| Phase | Target Window | Owner(s) | Key Deliverables |
| --- | --- | --- | --- |
| **Phase 0** | Dec 18, Afternoon | Both | Planning docs (`README.md`, `PROJECT_PLAN.md`, `ARCHITECTURE.md`, `API.md`) |
| **Phase 1** | Dec 18, Evening | A & B | Monorepo init (`frontend/`, `backend/`, `shared/`), strict TS, Vite + Tailwind + shadcn/ui, health endpoint, Vitest setup |
| **Phase 2** | Dec 18, Night | Member A | OpenAQ v3 & Open-Meteo clients, Zod schemas, US EPA AQI calculator, normalized models, mock fixtures |
| **Phase 3** | Dec 19, Morning | Member A | Haversine distance, Confidence Engine, Conflict detection, Recommendation Engine, Practice Window finder + unit tests |
| **Phase 4** | Dec 19, Afternoon–Evening | Member B | Full React dashboard, comparison cards, Leaflet map, Recharts forecast + duration selector, Demo mode banner |
| **Phase 5** | Dec 20, Morning | Member A (SAM) & B (Amplify) | `template.yaml`, EventBridge + Ingestion Lambda + DynamoDB + API Gateway, Amplify deploy, CloudWatch logs |
| **Phase 6** | Dec 20, Midday | Both | Integration tests, security/IAM audit, accessibility & responsive polish, error/empty state verification |
| **Phase 7** | Dec 20, Afternoon | Both | Final README, architecture diagram verification, hackathon pitch/demo script & dry run |

---

## 6. Measurable Acceptance Criteria per Phase

- **Phase 0**: All 4 planning docs created, APIs verified, data models/endpoints/algorithms specified, approved by user.
- **Phase 1**: `npm run build` and `npm test` pass in `frontend/` and `backend/`; shared types compile; local `/health` handler returns `200 OK`.
- **Phase 2**: Zod validates real/fixture OpenAQ & Open-Meteo payloads; US EPA AQI calculator matches reference breakpoints in unit tests; missing values remain `null` (never fabricated).
- **Phase 3**: Confidence Engine unit tests pass for proximity/freshness/completeness edge cases, multi-station conflict detection, insufficient-evidence refusal, and hazardous-AQI safety guardrails.
- **Phase 4**: Dashboard renders Ground A vs Ground B comparison, displays confidence breakdown, plots grounds + stations on Leaflet map, renders Recharts hourly forecast with practice window highlight, and passes TypeScript/Vite build.
- **Phase 5**: `sam validate` / `sam build` succeed; deployed API Gateway endpoints return live/demo DynamoDB data; EventBridge rule triggers ingestion Lambda cleanly; Amplify serves frontend.
- **Phase 6**: All unit + integration tests pass; zero secrets in frontend bundle; Lighthouse/keyboard navigation checks pass; loading/empty/error states verified.
- **Phase 7**: End-to-end demo script rehearsed; docs match implemented endpoints and architecture.
