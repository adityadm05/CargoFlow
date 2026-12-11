# CargoFlow · cargoes&goods

A maritime operations workspace for NVOCC teams: shipments, container inventory, vessels, voyages, exception management and simulated tracking. CargoFlow complements existing ERP, booking, billing and carrier systems.

**Source:** https://github.com/adityadm05/CargoFlow (private). **Public demo:** https://cargoesandgoods.runasp.net/ — Angular, API and SQL Server deployed on MonsterASP.NET Free. HTTPS workflow and restart persistence verified; HTTP redirects to HTTPS. User confirmed the hosted dashboard and tracking map work. Synthetic demo data only.

## Implemented capabilities

- API-driven operational dashboard and ECharts analytics.
- Customer creation; searchable, paginated shipments with draft editing and validated lifecycle transitions.
- Route-matched voyage assignment and transactional container reservations.
- Owned/partner equipment with availability and maintenance controls.
- Vessel creation, voyage scheduling, MapLibre sea routes and animated simulated positions.
- Simulated ETA delays, affected-shipment history, rule evaluation and alert acknowledgement/resolution.
- Responsive light maritime interface, reactive forms, keyboard-aware shipment dialogs, toasts and error/loading states.
- SQL Server migrations, unique active allocation constraints, rowversion concurrency, realistic synthetic seed data.

## Architecture

| Location | Responsibility |
|---|---|
| `src/CargoFlow.Api` | ASP.NET Core 10 LTS / EF Core SQL Server REST API |
| `src/cargoflow-web` | Angular 20, Tailwind, ECharts, MapLibre GL JS, GSAP |
| `tests/CargoFlow.Tests` | xUnit business rules and real SQL Server API integration tests |
| `scripts` | SQL setup, startup, validation and combined release packaging |
| `docs/ARCHITECTURE.md` | Relational ER diagram and workflow design |
| `docs/API.md` | API contracts and examples |
| `docs/HOSTING-RESEARCH.md` | Free-tier comparison and remaining hosting checks |

## Quick start (Windows)

Install .NET 10 SDK, Node 22.12+ and Docker Desktop with its Linux engine running. SQL Server Express/LocalDB or another SQL Server instance also works with environment configuration.

```powershell
./scripts/setup-local-sql.ps1
# Wait until SQL Server accepts connections, then:
./scripts/start-api.ps1
```

In another terminal:

```powershell
cd src/cargoflow-web
npm ci
npm start
```

Open http://127.0.0.1:4200. API: http://127.0.0.1:5080. Swagger in Development: http://127.0.0.1:5080/swagger. Generated development credentials stay in ignored `.tools/local-env.ps1`; never commit them. The current workspace includes a local SDK under `.tools/dotnet`; scripts use it automatically.

## Demonstration

1. Open **Shipments → New shipment**, choose a customer, Mumbai and Rotterdam, and enter cargo/weight.
2. In the detail drawer assign an upcoming matching voyage.
3. Allocate available origin equipment; observe the status and persisted timeline update.
4. Open **Vessel tracking** to inspect the voyage and route. Scheduled vessels remain at origin; underway voyages show animated simulated movement.
5. Trigger a simulated delay. The backend changes ETA and records affected shipments.
6. Open **Operational alerts**, acknowledge and resolve the alert, then inspect shipment history.
7. Use shipment lifecycle controls to record departure, arrival and delivery. Delivery releases equipment at the destination.

The **Explore the demo** button also explains this workflow. Map data is OpenFreeMap/OpenMapTiles/OpenStreetMap with visible attribution. No AIS or live carrier integration exists.

## Verification

```powershell
./scripts/test.ps1
```

`CARGOFLOW_TEST_SQL` enables real SQL Server tests. Each test creates and deletes its own uniquely named test database; it never resets the demo database. Without that setting integration tests explicitly skip. Last complete backend run: **20 passed, 0 failed, 0 skipped**. See PROGRESS.md for newer results and browser verification.

```powershell
./scripts/publish.ps1
```

Creates a combined .NET/Angular release directory and ZIP under ignored `artifacts/`. See DEPLOYMENT.md for production configuration and migration instructions.

## Scope and limitations

This release is a functional synthetic evaluator demo, without authentication or role-based access. It is not approved for confidential company data. Live AIS, carrier booking, billing, ERP replacement, automatic demo reset and arbitrary sea routes are outside this implementation. Free hosting does not provide a production SLA. Angular 20 is retained as requested; build-tool-only moderate dependency advisories are tracked in PROGRESS.md, while the shipped runtime dependency audit is clear.
