# CargoFlow deployment and development

## Prerequisites

Node 22.12+ compatible with Angular 20; .NET 10 SDK; Microsoft SQL Server 2022+ (free Express for local demo or Developer for development only). No alternative database is configured.

## Configuration

Use environment variables from `.env.example`; this file is documentation, not automatically loaded. Never commit real values. `ConnectionStrings__CargoFlow` is required. Set explicit `Cors__Origins__0` for separate hosting. Browser `public/config.json` supplies `apiUrl`; default `/api` works through the development proxy or production reverse proxy.

Demo controls require `Demo__Enabled=true`. Demo seed requires `Seed__Enabled=true`. Production should disable seed after initial provisioning. Seed must be idempotent and never erase existing records.

## Planned commands

```powershell
dotnet restore
dotnet tool restore
dotnet ef database update --project src/CargoFlow.Api
dotnet run --project src/CargoFlow.Api
cd src/cargoflow-web
npm ci
npm start
```

```powershell
dotnet test
dotnet publish src/CargoFlow.Api -c Release -o artifacts/api
cd src/cargoflow-web
npm run build
```

These commands will be verified as implementation proceeds; consult PROGRESS.md for actual outcomes.

## Production requirements

ASP.NET Core 10 runtime, persistent SQL Server, HTTPS, static Angular hosting with SPA route fallback, `/api` reverse proxy or explicit runtime API URL and CORS allowlist. Apply EF migrations before serving requests. Keep credentials in provider secrets. Terminate HTTPS at a trusted proxy; do not broadly trust forwarded headers.

## Hosting decision

Not selected. Near completion compare current free ASP.NET and SQL Server options, Angular hosting, SSL/subdomains, quotas, sleep/expiry, backup support, payment requirements and billing risks. No paid resources, paid APIs, or automatic paid upgrades. A frontend-only deployment is not completion.

## Acceptance

Verify public HTTPS, working API and database, persistence after restart, shipment creation, concurrent allocation rejection, tracking and delay-generated alerts. Record public URL and evidence here. Current public URL: none.
