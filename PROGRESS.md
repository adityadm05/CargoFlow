# CargoFlow engineering handover

## Overview and current phase

CargoFlow (cargoes&goods) is a complementary NVOCC operations platform. Phase 1: environment inspection and foundation. Work started 2026-12-10 (Asia/Calcutta).

## Environment verified

- Empty initial workspace; no existing Git repository or user files.
- Node 22.13.1, npm 10.9.2, Git and Git Credential Manager installed.
- Angular CLI, .NET SDK and SQL Server not found. MySQL exists but will NOT be substituted.
- Docker CLI installed; daemon unavailable.
- GitHub connector authenticated as adityadm05. CargoFlow lookup returns 404. Connector has no repository-create capability; investigate authenticated CLI/browser fallback.
- Network access needs sandbox escalation. npm registry access succeeded with escalation. Workspace-local .NET 10 installation started.

## Architecture decisions

- Angular 20 as explicitly requested, standalone lazy feature routes. .NET 10 LTS because .NET 8 support has ended as of client date.
- SQL Server only; filtered unique active-allocation index plus transactional allocation and rowversion concurrency.
- DTO REST contracts, services own business rules, centralized ProblemDetails errors.
- UTC timestamps; simulation is labelled and never described as AIS.
- Same-origin `/api` default with public runtime configuration for split hosting.
- Hosting deferred. Sites Worker runtime cannot host ASP.NET Core; no hosting resource created.
- Product UI name CargoFlow; cargoes&goods is the brand descriptor.

## Completed / files

Initial README, deployment guide, environment example, ignore rules, architecture and ER design.

## In progress / pending sequence

1. SDKs, GitHub private repository, SQL Server availability.
2. Entity model, migrations, realistic seed, transactional workflow services and API.
3. Angular shell, dashboard, shipment workflow, inventory, voyages, tracking, alerts and analytics.
4. Business/API integration tests, builds and end-to-end validation.
5. Free hosting research, approval where needed, deployment and public persistence checks.

## Tests and build

No application builds or tests executed yet. Environment commands only. Do not infer functionality from planned features.

## Version control

Repository URL: https://github.com/adityadm05/CargoFlow (private, creation confirmed by GitHub). Branch: main. Foundation commit: 15533dc. Initial push succeeded and set upstream origin/main.

## Core implementation milestone (in progress)

.NET 10.0.405 installed in ignored .tools/dotnet. Angular 20 scaffold and dependencies installed. Entities, SQL constraints, DTOs, shipment commands, alerts, projections, seed and REST controllers written; compilation pending. Swagger conflict identified and template OpenAPI package removed to use Swashbuckle consistently.

LocalDB MSI signature verified as Microsoft; installation failed with 1603 because Windows administrator membership is required. User asked to install .tools/SqlLocalDB.msi as administrator or configure an existing SQL Server. No database substitution. Database-dependent tests remain blocked until this is available.

Map provider: OpenFreeMap (https://openfreemap.org/) terms reviewed 2026-12-10: free public instance, commercial use allowed, no API key; attribution required and no SLA. Preserve MapLibre attribution. No hosting selected.

## Known limitations and deployment readiness

No SQL Server runtime, backend SDK installation pending, no repository created, no deployed application. Public deployment and persistence acceptance remain unfulfilled. Hosting provider and pricing verification intentionally deferred.

## Next action

Finish tool installation and implement the persisted core workflow before polishing the frontend.

## Validation milestone

- Backend build succeeded. Initial xUnit run: 16 passed, 4 SQL integration tests explicitly skipped, 0 failed. Four test-source warnings subsequently corrected; rerun pending.
- Angular production build succeeded: 401.90 kB initial raw bundle, approximately 100.41 kB transfer. Map and charts are lazy chunks. Fixed MapLibre named-export import after first build failed.
- Frontend includes lazy dashboard/analytics, shipment forms and drawers, equipment controls, customers, vessels/voyages, tracking and alert actions. All operational values come from API calls; no frontend mock dataset.
- Docker Desktop started successfully. Real SQL Server 2022 Developer image downloading; localhost-only 14339 binding, persistent cargoflow-sql-data volume, generated credential only in ignored .tools/local-env.ps1. This removes the LocalDB administrator prerequisite for development. Developer edition is not for production hosting.
- SQL migration InitialOperations generated. Allocation uniqueness and rowversion are in the migration. Database integration execution pending container readiness.
- Browser UI inspection and deployed acceptance not yet performed. Dialog keyboard/focus handling added.
