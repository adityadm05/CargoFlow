# CargoFlow engineering handover

## Latest context — 2026-12-12, Asia/Calcutta

- Latest application release: `461008c16993315eb6c47ee130c9780feb782110` on `main`, pushed to the same GitHub repository and deployed to the existing MonsterASP.NET website. Footer-only correction restores mobile brand/credit text, horizontal desktop links, a two-column mobile link layout, improved text contrast, and the label “Vessel tracking”. Backend and database were not changed.
- Production build passed; live HTML references `styles-GMRVBEQC.css` and `main-GPYXVI77.js`. GitHub remote SHA was verified after the push.
- A broader QA pass began, then the user explicitly stopped feature-by-feature testing and limited the release to the footer. Do not claim a complete UI audit or production readiness. The completed backend run passed 20 tests, zero failures/skips, with real SQL Server after starting Docker; the earlier failed attempt was due to SQL Server being stopped.
- Browser checks completed before scope reduction: footer desktop/mobile layout, menu/guide controls, customer creation/search, shipment validation/create/edit, voyage assignment and container allocation. QA used separate local database `CargoFlow_QA_20261211B` for mutations; hosted records were not changed. Local QA servers were stopped.
- Deferred, NOT shipped: header New shipment does not open the form when already on the shipment route; mobile menu lacks the existing dialog keyboard handling; dashboard “live tracking” wording remains despite simulation. Proposed fixes are preserved in ignored `.tools/deferred-qa-fixes.patch` and require a new scoped request before applying. The patch also contains the footer label change already released, so review before reuse.
- Canonical folder remains `C:\Users\Aditya\Desktop\Econship_Project - Copy`. Rename to `Econship_Project` was attempted but Windows denied it; user will rename later. Do not assume it has been renamed.
- User requested a simple company submission explanation, explicitly outside GitHub. Final Word/PDF and link/message text files belong in `C:\Users\Aditya\Desktop\CargoFlow Submission`; generation/render intermediates are ignored under `artifacts/submission`. No Drive upload, sharing changes or company message has been requested or sent. The user is considering sharing a Google Drive folder.
- `PROGRESS.md` is the project context/handover source; no separate context file existed. README styling description now reflects the deployed light UI. Submission documents must remain excluded from Git.

## Canonical local project and GitHub — 2026-12-11

- User chose to keep `C:\Users\Aditya\Desktop\Econship_Project - Copy`, which contains the final deployed UI. Use this folder for future work.
- Original `C:\Users\Aditya\Desktop\Econship_Project` was moved to the Windows Recycle Bin at the user's request. Confirmed original path absent and retained path present.
- Pre-removal audit: no original-only reachable Git commits or stashes; 269 non-generated project/deployment files compared, 251 identical, no original-only files. Differences were the updated UI and handover notes. Dependency/build caches and installed SDK/Web Deploy binaries were excluded; deployment inputs and saved artifacts were checked.
- User explicitly authorized committing and pushing final UI/deployment updates. Commit `2d901353dbadf664a439ef49e7773265d2f341e5` pushed to `main`; remote SHA verified. Origin remains `https://github.com/adityadm05/CargoFlow.git`, with local `main` tracking `origin/main`.
- Website and SQL deployment are unchanged by local folder removal. Credentials and audit artifacts remain ignored.

## UI-only deployment — 2026-12-11

- Compared the original `Econship_Project` against this copy: all 22 backend files, migrations, models, seed data, API contracts, tests, and saved database connection settings match. Source comparison: 65 identical files, 17 changed frontend files, 7 added frontend assets/component files, none missing.
- User explicitly requested publishing the redesigned UI to the same MonsterASP.NET website. Angular production build passed.
- Added `scripts/deploy-monster-ui.ps1`: preview by default; `-Apply` uploads only the built Angular browser directory to existing `site116519/wwwroot`, preserving unknown remote files. No backend binaries, server web.config, database configuration, migrations, or seeding are part of this upload.
- Preview and upload succeeded: 22 additions, 3 updates, zero deletions, 3,224,389 bytes. Existing HTTPS website remains https://cargoesandgoods.runasp.net/.
- Certificate-validated HTTP checks passed for health, dashboard, analytics, voyages, customers, containers, alerts, and shipment/tracking/analytics deep links. All 31 hosted static assets match local production-build SHA-256 hashes.
- All 33 shipment records in the API list response match the read-only pre-deployment snapshot exactly. No workflow mutations were used for verification. This is not a full database-row audit or a browser visual check.
- Redacted deployment log and pre-deployment snapshot remain ignored under `.tools` and `artifacts`. Original project folder was not modified. UI source changes and deployment helper remain local; no Git commit or push was requested.

Updated 2026-12-12 · Asia/Calcutta. Read the latest context above and inspect Git before continuing. Older sections below retain historical verification details.

## Current state

Phases 1–4 implemented and locally verified. Phase 5: public HTTPS frontend/API/SQL deployed and workflow/persistence verified. User confirmed the hosted dashboard and tracking map work. This is a functional synthetic evaluator demo.

- Product: CargoFlow · cargoes&goods, complementary NVOCC operations platform, not ERP/carrier/billing replacement.
- Source: https://github.com/adityadm05/CargoFlow (private).
- Current branch: main. Latest verified application deployment: 461008c16993315eb6c47ee130c9780feb782110 (footer correction).
- Public HTTPS URL: https://cargoesandgoods.runasp.net/. User-created Free website site116519 and SQL database db86837 are deployed and working. Support enabled SSL; certificate validation and HTTPS workflow passed. HTTP redirects with 307.
- Local API address when started: http://127.0.0.1:5080; Angular development server: http://127.0.0.1:4200. QA servers are currently stopped.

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

- Public HTTPS frontend/API/SQL, full API workflow and hosted restart persistence verified. User confirmed hosted dashboard and tracking map work; automated browser control remains unavailable.
- Unauthenticated synthetic demo: never enter confidential real company data. Employee RBAC/authentication not implemented.
- Predefined demo sea routes only; no live AIS, carrier API, billing/ERP integration or automatic reset.
- Map movement is schedule-based plus visual simulation; scheduled voyages remain at origin. Shipments use manual operational milestones.
- Existing initial demo records can show manually recorded lifecycle milestones ahead of voyage schedules; evaluator-created workflow is validated. Seed refresh never rewrites existing data.
- Moderate build-tool advisories remain; runtime audit is clear.

## Hosting research and authorization

Recommended MonsterASP.NET Free: .NET 10/IIS, persistent MSSQL, 1 site/5 GB files, 256 MB RAM, 1 GB database, free subdomain, no credit card. HTTPS requires support activation after upload. No automated backups, idle shutdown, inactive services archived after six months. Exact traffic and idle limits still need confirmation. Cloudflare Pages alone cannot host the .NET/SQL stack; Render Free lacks persistent SQL Server and free PostgreSQL expires after 30 days.

**User approved on 2026-12-10:** deploy to explicit MonsterASP.NET Free plan, one website and SQL Server DB, no card/paid add-ons; send support request for free HTTPS and traffic/idle limits. Account sign-in/creation and verification may require user takeover. No paid service or domain is authorized.

## Next actions

1. Record and push HTTPS verification and redirect configuration; verify origin/main.
2. Hosted dashboard and tracking map visually confirmed by user; no launch-blocking check remains.
3. Exact free traffic/idle limits remain unanswered by support; SSL activation reply did not specify them. No paid changes authorized.
4. Maintain the synthetic demo, preserve SQL data and use the documented deployment scripts for future releases.

## Verified full implementation push
Commit 43ffbf9eb25ca9718d2d0f1c86606dcf5e89849d on main pushed successfully; git ls-remote confirmed the same SHA on origin/main. Includes Angular UI, SQL integration fixes, migration expansion, publish tooling and deployment documents. Hosting setup is the remaining objective. This handover entry will be included in the next documentation commit.

## Deployment continuation — 2026-12-11
User confirmed MonsterASP.NET sign-in and reiterated authorization to continue the Free deployment. Browser automation could not initialize: `failed to write kernel assets: The system cannot find the path specified. (os error 3)`. Resetting the browser tool and reconnecting produced the same failure before page access. No hosting resources were created, no configuration changed, and no support request submitted in this attempt. Release ZIP remains available at artifacts/release.zip (31,055,676 bytes). Local git status contains only this progress document modification. Resume by inspecting the signed-in hosting dashboard once browser tooling is available; existing free-resource and HTTPS-request approval remains valid.

## Post-restart deployment retry — 2026-12-11
User restarted Codex and confirmed continued free-deployment authorization. Browser initialization still fails with the same kernel-assets path error. The supported alternative Computer Use runtime (node_repl + @oai/sky) also fails before initialization with that same error. Both UI access routes are unavailable; this is not a MonsterASP.NET sign-in or permission failure. No hosting changes or support messages occurred. Deployment remains pending UI-tool repair or user-provided hosting deployment configuration stored locally in ignored files (never in chat or Git).

## Hosted deployment milestone — 2026-12-11
- User supplied a Web Deploy profile and local SQL connection string under ignored .tools. Verified target site116519 and db86837 without displaying credentials.
- Downloaded Microsoft-signed Web Deploy 4 client and extracted it into .tools/webdeploy-client; no system service installed. First preview failed due to transient DNS, subsequent preview and upload succeeded with TLS certificate validation enabled.
- Uploaded tested artifacts/release through private artifacts/monster-release staging: 120 additions, zero deletions, 92,765,625 bytes. IIS environment variables configure Production, demo simulation, SQL connection and initial seed. Provider's supplied SQL connection is internal datacenter access (Encrypt=False), never used for remote public SQL.
- Database migrations and synthetic seed succeeded. Disabled seed in a second deploy (one web.config update); startup configuration change recycled the app. Hosted shipment CF-7E51AC3E0E, its CGFU1000015 allocation and six timeline events survived.
- Actual public checks: root, /shipments, /tracking, /health, /api/dashboard, /config.json, map worker all HTTP 200; health reports healthy; config uses /api without localhost. /web.config and unknown API route return 404. Underway voyage routes/positions present.
- Hosted synthetic workflow passed: create shipment, assign voyage, allocate container, reject duplicate with 409, +12h ETA adjustment, voyage alert generation, acknowledgement and resolution, timeline persistence. The verification script's initial array and alert-association assumptions were corrected; no application change was required.
- HTTPS check currently fails with connection reset; no HTTPS completion claim. User confirmed sending provider ticket for free activation and traffic/idle/archive limits and will share response. Browser tool still cannot initialize; public visual interaction not yet verified, previous local walkthrough passed.
- Added scripts/deploy-monster.ps1 (preview by default, seed off unless InitializeDatabase, preserve remote files, redact credentials) and scripts/verify-hosted-workflow.ps1 (creates synthetic records and delay). Updated README/DEPLOYMENT/hosting evidence.
- Secrets remain ignored: publishSettings, SQL text, generated deployment web.config. No paid resources or upgrades were activated by this deployment.

## Verified deployment milestone push
Commit 4291419c87b2625ab4692c134e6922f02717ffb0 on main pushed successfully; git ls-remote verified the identical SHA on origin/main. Includes deployment scripts, credential-safe configuration handling, hosted verification script and deployment documentation. Pending: provider HTTPS activation/limits response, HTTPS redirect and public browser walkthrough. This post-push handover entry will be included in the next documentation milestone.

## HTTPS verification — 2026-12-11
Support ticket 12557 confirmed SSL enabled. Certificate-validated HTTPS returned 200 for root, shipment/tracking deep links, health, dashboard, analytics, runtime config and map worker. Full hosted-workflow script passed over HTTPS: CF-C92D139B22 creation, voyage assignment, allocation, duplicate 409, exact +12h ETA adjustment, voyage alert acknowledgement/resolution, timeline and route/position data. An IIS HTTPS redirect was deployed in web.config (307 preserves request methods; fixed canonical hostname, query/path preservation, ACME challenge exclusion). Verified HTTP /shipments?status=Draft redirects to the matching HTTPS URL. Shipment allocation and six timeline events persisted across this configuration recycle with seeding disabled. Browser tool still fails before initialization; requested user's dashboard and tracking visual check. Exact traffic/idle limits remain unspecified in support reply.

User confirmed: dashboard and tracking map both work on the public HTTPS website. Public launch acceptance is complete for the synthetic evaluator demo. Numeric traffic/idle quotas remain an operational documentation limitation, not a failed functional check.

## Verified HTTPS launch push
Commit 4ae6fdd87f797b8097fe5601d1e9840a64e96023 on main pushed successfully and git ls-remote confirmed the same SHA on origin/main. Initial push failed on transient GitHub DNS; retry after DNS resolution succeeded. Public HTTPS app/API/SQL, full workflow, restart persistence and user-confirmed dashboard/map satisfy functional demo launch acceptance. No launch-blocking task remains. Exact provider traffic/idle limits remain undocumented by support. This post-push entry is local handover memory for the next documentation update.
