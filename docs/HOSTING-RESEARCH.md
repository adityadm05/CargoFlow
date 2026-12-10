# Hosting research · 2026-12-10

Deployment update 2026-12-11: user created the Free website site116519 and MSSQL database db86837. Combined app is deployed at http://cargoesandgoods.runasp.net/. Database migration/seed, public API workflow and persistence after an app recycle passed. HTTPS is not active yet; user submitted the support request for activation and exact traffic/idle limits. Full HTTPS/browser acceptance remains outstanding.

| Option | Required stack | Free limits / restrictions | Decision |
|---|---|---|---|
| MonsterASP.NET Free | Native .NET 10/IIS, persistent MSSQL, Angular static files in API wwwroot | 1 site, 5 GB files, 256 MB RAM, 1 × 1 GB DB, free runasp.net/tryasp.net subdomain, no credit card. Traffic described only as “limited”; no numeric quota verified. HTTPS requires support activation after upload. No daily backups, no always-running, inactive services archived after 6 months. | Best candidate for a synthetic evaluator demo, subject to account access, HTTPS confirmation and exact traffic/idle limits. |
| Cloudflare Pages Free + external API/SQL | Angular static hosting only; cannot run ASP.NET Core/SQL Server | Requires a separate backend and persistent SQL host; does not alone satisfy deployment. | Optional frontend split; same-origin MonsterASP deployment is simpler. |
| Render Free | ASP.NET can run via container, but no native persistent SQL Server offering | Free services have no persistent disks; free PostgreSQL expires after 30 days and is the wrong DB. 750 free instance-hours; bandwidth overages may incur billing depending on account. | Does not satisfy SQL Server persistence and zero-charge requirements as a complete stack. |
| Sites | Static Angular possible; server runtime is Cloudflare Worker | Cannot execute .NET server or SQL Server. | Not a full-stack solution for this specification. |

Recommendation: deploy the combined Angular + ASP.NET package with a separate persistent MSSQL database on MonsterASP's explicit Free plan after approval and account sign-in. Obtain free HTTPS via the required support request; no HTTPS acceptance until activated. Do not select Premium, add payment details, purchase a domain or activate paid add-ons. No automatic upgrade is authorized. If HTTPS or resource limits cannot be met free, report the limitation before proceeding.

This is demo-grade hosting, not a commercial uptime commitment. The application has no authentication and must contain synthetic data only. Real employee deployment requires authentication, authorization and a production operational review.

Sources checked:

- https://www.monsterasp.net/ASP.NET-Freehosting/
- https://help.monsterasp.net/getting-started/first-steps/free-vs-premium
- https://help.monsterasp.net/domains-https/https/lets-encrypt
- https://help.monsterasp.net/websites/configuration/always-running
- https://www.monsterasp.net/Terms/
- https://render.com/docs/free

Still to verify in the chosen account: current explicit Free plan, numeric traffic quota, idle timeout, certificate eligibility/activation time, DB connection and migration permissions, backup/export access, no billing method or auto-upgrade, deployed memory usage, API reachability and database survival across application restart.

User authorization received 2026-12-10: proceed with the explicit MonsterASP.NET Free website and SQL Server database, and send the free HTTPS / traffic and idle limits support request. No paid add-ons or payment details authorized.

HTTPS verification update 2026-12-11: support ticket 12557 enabled SSL. Validated HTTPS endpoints and full API workflow; added HTTP-to-HTTPS redirect and reverified SQL persistence after recycle. Canonical URL: https://cargoesandgoods.runasp.net/. Support did not answer numeric traffic or idle limits in that reply. Hosted visual confirmation remains pending browser-tool recovery or user confirmation.

User subsequently confirmed the public HTTPS dashboard and tracking map both work. Functional launch acceptance is complete.
