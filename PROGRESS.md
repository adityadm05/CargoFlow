# CargoFlow engineering handover

Updated 2026-12-10 · Asia/Calcutta. Read this file and inspect Git before continuing.

## Current state

Phases 1–4 implemented and locally verified. Phase 5: public deployment in progress. This is a functional synthetic evaluator demo; public launch is NOT complete.

- Product: CargoFlow · cargoes&goods, complementary NVOCC operations platform, not ERP/carrier/billing replacement.
- Source: https://github.com/adityadm05/CargoFlow (private).
- Current branch: main. Last verified pushed implementation: dc41778 (API foundation). Full UI/release milestone is being committed next.
- Public URL: none. Hosting resources: none created yet.
- Local published app: http://127.0.0.1:5080 (API and Angular together).

## Environment and stack

Node 22.13.1; Angular 20.3.x; TypeScript 5.9; Tailwind; ECharts; MapLibre GL JS 6.21; GSAP. ASP.NET Core 10 LTS / SDK 10.0.405; EF Core 10.0.16; SQL Server 2022 Developer locally in Docker. xUnit + WebApplicationFactory integration tests.

.NET is installed in ignored `.tools/dotnet`. Docker Desktop Linux engine is running. SQL container `cargoflow-sql`, persistent volume `cargoflow-sql-data`, localhost-only port 14339. Credentials generated in ignored `.tools/local-env.ps1`; never print or commit this file. LocalDB installation failed because Windows administrator permissions were missing; Docker resolved the prerequisite without a database substitution. User was informed LocalDB is unnecessary.

## Implemented modules

- Customer records, shipment creation/draft editing, bounded pagination/search/status/route/customer filters.
- Suitable voyage assignment, container reservation with origin/status/capacity validation, shipment lifecycle transitions, delivery/cancellation equipment release.
- Owned and partner inventory, maintenance/unavailable controls; vessels and voyage scheduling.
- Persisted shipment timelines, simulated delay/ETA updates and affected-shipment history.
- Rule-based missing allocation, stale draft, upcoming arrival and low inventory alerts; idempotent unresolved rules, acknowledgement/resolution and history.
- Backend-driven dashboard/analytics: totals, monthly volume, container utilization, status distribution, voyage ETA performance, recent events and arrivals.
- Angular lazy routes, reactive forms, dark maritime shell, interactive ECharts, MapLibre routes/markers, reduced-motion support, KPI counters, toasts, skeletons, keyboard-aware drawers/modals and responsive layouts.

## Architecture and database decisions

Normalized Customer, Port, Vessel, Voyage, Shipment, Container, ShipmentContainerAllocation, Alert and ShipmentStatusHistory. DTO contracts; workflow logic in scoped services; centralized ProblemDetails errors and structured logs. SQL Server filtered unique active-container index plus serializable transaction and rowversions protect concurrent reservations. Foreign keys restrict deletion. Description fields allow operational text up to 2000 characters.

Migrations: InitialOperations; ExpandOperationalDescriptions (Up expands columns, does not discard data). Startup seed only populates empty reference tables; no destructive reset. UTC storage, local display. `/api` default runtime URL with explicit CORS origins for split hosting. No production localhost dependency. MapLibre worker assets are explicitly packaged under `/maplibre`.

OpenFreeMap public tiles reviewed 2026-12-10: free commercial use/no API key, attribution preserved, no SLA. Tracking is always labelled simulated, never AIS.

## Files and documentation

`src/CargoFlow.Api`: entities, contracts, DbContext, migrations, seed/route catalog, services, controllers and middleware.
`src/cargoflow-web`: core HTTP/toast service, typed models, shared UI/map/chart/dialog/counter components and eight lazy feature routes.
`tests/CargoFlow.Tests`: workflow rules and real SQL Server API integration tests.
`scripts`: local SQL setup, API startup, tests and combined publish script.
`docs/ARCHITECTURE.md`: ER diagram; `docs/API.md`: endpoint contracts; `docs/HOSTING-RESEARCH.md`: provider evidence.
`README.md`, `DEPLOYMENT.md`, `.env.example`, `.gitignore`: setup/deployment/configuration.

## Actual verification results

- Latest backend run: **20 passed, 0 failed, 0 skipped**, real SQL Server. Includes create/assign/allocate, invalid input and route rejection, concurrent reservation (exactly one success), ETA delay, alert generation, acknowledge/resolve, delivery release and timeline persistence.
- Production Angular build: passed; 402.94 kB initial raw / approximately 101.41 kB transferred. Map/chart bundles lazy loaded.
- Published .NET Release build: passed. Combined package: `artifacts/release.zip`; migration script: `artifacts/migrations.sql`. Artifacts are ignored, not committed.
- Published app HTTP checks: root, `/shipments`, `/config.json`, `/maplibre/maplibre-gl-worker.mjs`, `/health` all returned 200.
- Persistence: browser-created shipment CF-6C16ADA166 and its allocation were retrieved after stopping the development API and starting the published production API against the same database.
- Browser walkthrough: created Mumbai–Rotterdam cotton shipment, assigned VOY-2026-101, allocated CGFU1000017, triggered +12h simulated delay, acknowledged/resolved resulting alert. Map tiles/routes/markers rendered. Mobile alert page inspected at 390×844. No errors in the corrected verification tab console.
- npm runtime audit (`--omit=dev`): zero reported vulnerabilities. Full build-tool audit: 18 moderate advisories in Angular 20 toolchain; patched tar override removed high-severity issue. Do not force audit fixes that downgrade Angular. Angular 20 is retained because explicitly requested.

## Bugs found and fixed

- Swagger template OpenAPI dependency conflicted with Swashbuckle; removed duplicate implementation.
- EF positional-record projections could not translate subsequent filters; switched query DTOs to member initializers.
- SQL deadlocks wrapped by EF returned 500; normalized nested SQL concurrency exceptions to 409. Concurrent integration test now passes.
- Angular MapLibre default import and worker asset resolution fixed.
- Voyage/container select controls did not trigger button state updates; now use signals and change handlers. Browser verified assignment/allocation.
- Dialog ElementRef type corrected; keyboard focus handled.
- Windows npm ci failed while dev server held native module open; stopped dev server and reran successfully. Stop the dev server before clean dependency installs.

## Known limitations

- No public deployment yet. Production-host HTTPS and persistence acceptance are outstanding.
- Unauthenticated synthetic demo: never enter confidential real company data. Employee RBAC/authentication not implemented.
- Predefined demo sea routes only; no live AIS, carrier API, billing/ERP integration or automatic reset.
- Map movement is schedule-based plus visual simulation; scheduled voyages remain at origin. Shipments use manual operational milestones.
- Existing initial demo records can show manually recorded lifecycle milestones ahead of voyage schedules; evaluator-created workflow is validated. Seed refresh never rewrites existing data.
- Moderate build-tool advisories remain; runtime audit is clear.

## Hosting research and authorization

Recommended MonsterASP.NET Free: .NET 10/IIS, persistent MSSQL, 1 site/5 GB files, 256 MB RAM, 1 GB database, free subdomain, no credit card. HTTPS requires support activation after upload. No automated backups, idle shutdown, inactive services archived after six months. Exact traffic and idle limits still need confirmation. Cloudflare Pages alone cannot host the .NET/SQL stack; Render Free lacks persistent SQL Server and free PostgreSQL expires after 30 days.

**User approved on 2026-12-10:** deploy to explicit MonsterASP.NET Free plan, one website and SQL Server DB, no card/paid add-ons; send support request for free HTTPS and traffic/idle limits. Account sign-in/creation and verification may require user takeover. No paid service or domain is authorized.

## Next actions

1. Push full tested implementation and record verified commit.
2. Open MonsterASP.NET account setup; obtain user sign-in/verification when needed.
3. Create only approved Free resources; configure secrets privately and upload release ZIP.
4. Apply migrations/seed, disable seed after provisioning, request free HTTPS and exact limits.
5. Validate public HTTPS frontend/API/SQL, creation/allocation/delay/alerts, and persistence after host restart. Record real public URL only after successful verification.
