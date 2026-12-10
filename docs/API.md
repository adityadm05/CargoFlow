# REST API

Base URL: `/api`. Requests and responses use JSON and UTC ISO 8601 timestamps. Enum values use strings. Swagger UI is available at `/swagger` in Development; production disables it by default.

| Resource | Read | Commands |
|---|---|---|
| Customers | GET /customers | POST /customers |
| Ports | GET /ports | Seeded reference data |
| Shipments | GET /shipments, GET /shipments/{id} | POST /shipments, PUT /shipments/{id}, POST /shipments/{id}/voyage, /containers, /status |
| Containers | GET /containers | POST /containers, PUT /containers/{id}/status |
| Vessels | GET /vessels | POST /vessels |
| Voyages | GET /voyages | POST /voyages, POST /voyages/{id}/delay (demo enabled only) |
| Alerts | GET /alerts | POST /alerts/evaluate, /alerts/{id}/acknowledge, /alerts/{id}/resolve |
| Reporting | GET /dashboard, /analytics | Read-only computed metrics |
| Capabilities | GET /capabilities | Reports simulation availability |
| Health | GET /health (outside /api) | Returns 503 if SQL Server is unavailable |

Shipment filters: `search`, `status`, `origin`, `destination`, `customer`, `page`, `pageSize`. Containers: `search`, `status`, `port`, `page`, `pageSize`. Alerts: `state=open|resolved|all`, `page`, `pageSize`. Page size capped at 100. Voyage suitability: `origin`, `destination`, `available=true`.

## Core request examples

POST /shipments:
```json
{"cargo":"Organic cotton textiles","weightKg":12000,"requiredContainers":1,"customerId":1,"originPortId":1,"destinationPortId":2}
```
Use IDs returned by customer/port endpoints, not assumed numeric IDs.

POST /shipments/{id}/voyage: `{"voyageId":1}`

POST /shipments/{id}/containers: `{"containerId":1}`

POST /shipments/{id}/status: `{"status":"InTransit"}`

POST /voyages/{id}/delay: `{"hours":12,"reason":"Port congestion"}`

PUT /containers/{id}/status: `{"status":"UnderMaintenance"}`

Alert acknowledgement/resolution and rule evaluation accept an empty JSON body `{}`.

## Error contract

400 = malformed input or validation, 403 = demo command disabled, 404 = missing record, 409 = invalid state or concurrency conflict, 500 = unexpected failure with trace ID (no sensitive details). Errors use ProblemDetails; validation errors include field messages. On 409 refresh availability before retrying.

## Data and operational boundaries

The unauthenticated deployment profile is an isolated synthetic demo. Do not enter confidential customer or operational data. Live AIS, billing, bookings with carriers, ERP integration, authentication/RBAC and automatic carrier synchronization are not implemented. Cancel/complete releases a container; arbitrary active-container release is intentionally unavailable. Demo reset is disabled to protect shared records. Startup seed is idempotent and preserves existing data.
