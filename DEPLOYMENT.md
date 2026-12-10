# Deployment and development

## Local environment

- .NET 10 SDK (workspace installed version 10.0.405), EF Core 10.0.16.
- Node 22.12+ (verified 22.13.1), npm, Angular 20.
- Microsoft SQL Server 2022 or later. Local Docker Developer edition is for development/testing only. Production must use a properly licensed provider SQL Server or free Express where appropriate.

Run `scripts/setup-local-sql.ps1` once, then `scripts/start-api.ps1`. The setup script binds SQL only to 127.0.0.1:14339 and stores data in Docker volume `cargoflow-sql-data`. Existing containers are started without overwriting data. Credentials are generated into ignored `.tools/local-env.ps1`. Keep that file private.

Frontend: `cd src/cargoflow-web; npm ci; npm start`. Its development proxy routes `/api` to port 5080. That localhost target exists only in development configuration.

## Environment configuration

| Setting | Purpose |
|---|---|
| `ConnectionStrings__CargoFlow` | Required SQL Server connection, supplied through environment/provider secrets |
| `Cors__Origins__0` | Exact HTTPS frontend origin for split hosting; additional numbered entries allowed |
| `Seed__Enabled` | Apply migrations and seed only if reference tables are empty; disable after production provisioning |
| `Demo__Enabled` | Enable simulated delay commands; false when absent |
| `ASPNETCORE_ENVIRONMENT` | Development enables Swagger; use Production in public hosting |
| `ASPNETCORE_URLS` | Bind address on standalone hosts; hosting platforms may set it themselves |
| `CARGOFLOW_TEST_SQL` | Test-only SQL connection with CREATE DATABASE permission |

`.env.example` contains placeholders and is not automatically loaded. `public/config.json` configures the browser `apiUrl`; `/api` is the same-origin default. For split hosting set a full HTTPS API base URL and the API's explicit CORS allowlist. Never place secrets in browser config.

## Migrations and seeding

```powershell
dotnet tool restore
dotnet ef database update --project src/CargoFlow.Api
```

Set the SQL connection first. Workspace SDK users should add `.tools/dotnet` to PATH and DOTNET_ROOT. `Seed__Enabled=true` also applies migrations at startup and seeds only an empty database. Seeding does not erase or reset records. A production migration account may differ from a least-privilege runtime account.

```powershell
dotnet ef migrations script --idempotent --project src/CargoFlow.Api --output artifacts/migrations.sql
```

For a managed host where database creation is unavailable, create the empty database in the provider panel and run migrations against that database.

## Build, test and publish

```powershell
./scripts/test.ps1
./scripts/publish.ps1
```

The publish script runs `npm ci`, Angular production build, `dotnet publish -c Release --no-self-contained`, copies Angular assets into `wwwroot` and creates a ZIP. It refuses to overwrite an existing release directory; pass another `-OutputDirectory` for a later build. No local secrets are copied.

Upload the **contents** of the release ZIP to the website root. IIS receives a generated `web.config`; use .NET 10. Static files and API run together, so SPA navigation and `/api` need no separate CORS setup. For separate static hosting configure fallback to `index.html` and runtime API URL.

HTTPS must be enforced by the selected host/reverse proxy after its certificate is active. Do not expose database ports publicly or disable TLS certificate validation for a production database. The app does not blindly trust forwarded headers. The only TrustServerCertificate=true example is local development SQL.

## Hosting recommendation and approval boundary

See docs/HOSTING-RESEARCH.md. MonsterASP.NET Free is the strongest candidate: native .NET, persistent MSSQL, one free subdomain, no credit card. Its free HTTPS is activated by support after upload, memory is 256 MB, database is 1 GB, no automatic backups and idle shutdown applies. Numeric traffic and idle limits still need provider/account confirmation. No resource has been created; provider selection and account access are pending.

After approval:

1. Sign in/create the user-owned provider account, selecting only the explicit Free plan. Never enter payment details or enable paid add-ons.
2. Create one .NET 10 website and MSSQL database. Configure environment variables securely.
3. Upload the combined release; apply migrations and synthetic seed, then disable startup seed.
4. Request the provider's free HTTPS certificate activation (support message requires explicit authorization to send).
5. Enforce HTTPS and validate the complete public workflow below.
6. Export a database backup manually; free plan has no automated backups.

## Deployment acceptance (not yet complete)

- Public HTTPS URL: **none yet**.
- Verify Angular shell/deep routes, API health, database connectivity and map workers.
- Create a shipment, assign a voyage and container, simulate delay, acknowledge/resolve alerts.
- Restart the hosted API and confirm the created record, allocation and timeline persist.
- Verify production runtime config contains no localhost URLs, production Swagger is disabled, SQL credentials are not in frontend assets, and no billing method or paid service was activated.

Do not claim launch after a frontend-only upload or before HTTPS and persistence are verified.
