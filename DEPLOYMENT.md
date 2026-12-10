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

See docs/HOSTING-RESEARCH.md. MonsterASP.NET Free was approved by the user and selected: native .NET, persistent MSSQL, one free subdomain, no credit card. Its free HTTPS is activated by support after upload, memory is 256 MB, database is 1 GB, no automatic backups and idle shutdown applies. Numeric traffic and idle limits still need provider confirmation. The user created website site116519 and SQL database db86837; CargoFlow is deployed.

After approval:

1. Sign in/create the user-owned provider account, selecting only the explicit Free plan. Never enter payment details or enable paid add-ons.
2. Create one .NET 10 website and MSSQL database. Configure environment variables securely.
3. Upload the combined release; apply migrations and synthetic seed, then disable startup seed.
4. Request the provider's free HTTPS certificate activation (support message requires explicit authorization to send).
5. Enforce HTTPS and validate the complete public workflow below.
6. Export a database backup manually; free plan has no automated backups.

## Actual deployment — 2026-12-11

HTTP demo: http://cargoesandgoods.runasp.net/. The complete Angular/.NET release was uploaded via Web Deploy (120 additions, zero deletions). SQL migrations and synthetic seeding succeeded on the hosted SQL Server. Startup seeding was then disabled by updating IIS environment variables in web.config, recycling the application. Credentials exist only in ignored local files and the hosted server configuration, never in browser assets or Git. The supplied local database connection uses the provider's internal datacenter endpoint and Encrypt=False as documented by the provider; it is not used for public remote SQL access.

Deployment inputs (ignored): `.tools/cargoesandgoods.runasp.net-WebDeploy.publishSettings` and `.tools/monster-sql-connection.txt`. Signed Microsoft Web Deploy 4 client was extracted under `.tools/webdeploy-client` without installing a service. `artifacts/monster-release` is the private deployment staging directory; its web.config contains credentials. Never upload that directory to Git or share it as a downloadable artifact.

```powershell
# Preview only; no remote changes:
./scripts/deploy-monster.ps1
# Upload, preserving remote files not in the package; seeding disabled by default:
./scripts/deploy-monster.ps1 -Apply
# Only for provisioning an empty database or deliberately applying new migrations:
./scripts/deploy-monster.ps1 -Apply -InitializeDatabase
# This check creates synthetic demo records and applies a 12-hour voyage delay:
./scripts/verify-hosted-workflow.ps1 -BaseUrl https://cargoesandgoods.runasp.net
```

The staging directory is reused. For a future release, refresh its application files from a new tested publish output before deploying; retain the generated private web.config or let the deploy script regenerate it. The script deliberately does not delete unknown remote files.

Public API workflow verified: shipment CF-7E51AC3E0E, voyage assignment, container CGFU1000015, duplicate allocation HTTP 409, exact +12h ETA adjustment, generated voyage alert, acknowledgement/resolution and six timeline events. Initial smoke-script assumptions about PowerShell arrays and voyage-level alert association were corrected; these were verification script errors, not API failures.

User confirmed submitting the HTTPS/limits support ticket. Browser automation remains unavailable due to a tool initialization error, so hosted visual/map interaction checks require restored browser tooling or manual confirmation. Local visual walkthrough previously passed.

## HTTPS launch verification — 2026-12-11

Support ticket 12557 confirmed SSL activation. Certificate-validated HTTPS requests succeeded and the full workflow script passed on HTTPS (shipment CF-C92D139B22). IIS now redirects HTTP with 307, preserving methods, paths and queries; ACME renewal paths are excluded. HTTPS shipment allocation and timeline persisted across the configuration recycle. User confirmed the public dashboard and tracking map both work. Automated browser control remains unavailable; the visual result is user-confirmed. Exact traffic/idle limits were not included in support's reply.

## Deployment acceptance

- Public HTTPS URL: **https://cargoesandgoods.runasp.net/**. Validated TLS; HTTP redirects to HTTPS.
- Passed: Angular shell/deep routes, API health, SQL connectivity, dashboard/analytics and map worker assets.
- Passed HTTPS API workflow: creation, voyage assignment, container allocation, duplicate rejection, simulated delay, alert acknowledge/resolve and timeline.
- Passed hosted restart persistence: created shipment, allocation and timeline remain.
- Runtime config uses same-origin /api without localhost; server web.config returns 404; credentials are excluded from browser assets and Git. No paid service or billing method was activated by deployment.
- User confirmed hosted dashboard and tracking map both work.

Do not claim launch after a frontend-only upload or before HTTPS and persistence are verified.
