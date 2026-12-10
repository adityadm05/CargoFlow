# CargoFlow · cargoes&goods

Smart shipping operations and container management for an NVOCC. This complementary operations platform does not replace an ERP, booking, billing, or carrier system. Vessel tracking is explicitly simulated.

## Stack and structure

- `src/CargoFlow.Api`: ASP.NET Core 10 LTS, EF Core and Microsoft SQL Server; controllers, contracts, services, entities, data and middleware.
- `src/cargoflow-web`: Angular 20, reactive forms, Tailwind, ECharts, MapLibre GL JS and GSAP.
- `tests/CargoFlow.Tests`: xUnit business and API integration tests.
- `docs`: database relationships and API workflow.
- `scripts`: reproducible development helpers.

## Demonstration workflow

Create a Mumbai → Rotterdam shipment, choose a matching voyage, allocate an available container, inspect its history and simulated tracking, trigger a voyage delay, then acknowledge and resolve the generated operational alert.

See [DEPLOYMENT.md](DEPLOYMENT.md) for setup and [PROGRESS.md](PROGRESS.md) for verified implementation and test status. Repository creation and public deployment are pending; no public URL exists yet.
