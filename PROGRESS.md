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

Repository URL: pending. Branch: pending initialization (`main` intended). Latest commit: none. Last successful push: none.

## Known limitations and deployment readiness

No SQL Server runtime, backend SDK installation pending, no repository created, no deployed application. Public deployment and persistence acceptance remain unfulfilled. Hosting provider and pricing verification intentionally deferred.

## Next action

Finish tool installation and implement the persisted core workflow before polishing the frontend.
