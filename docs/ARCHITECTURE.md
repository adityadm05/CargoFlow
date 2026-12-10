# Architecture and workflow

The Angular application uses typed HTTP services and lazy feature routes. API controllers validate contracts and delegate to scoped operational services. EF Core maps a normalized SQL Server model. Responses are DTO projections, never tracked entity graphs.

## Entity relationships

```mermaid
erDiagram
  Customer ||--o{ Shipment : places
  Port ||--o{ Shipment : origin_destination
  Vessel ||--o{ Voyage : operates
  Port ||--o{ Voyage : origin_destination
  Voyage |o--o{ Shipment : carries
  Shipment ||--o{ ShipmentContainerAllocation : reserves
  Container ||--o{ ShipmentContainerAllocation : history
  Port ||--o{ Container : located_at
  Shipment ||--o{ ShipmentStatusHistory : records
  Shipment |o--o{ Alert : relates
  Voyage |o--o{ Alert : relates
  Container |o--o{ Alert : relates
```

All entities have integer PKs. Codes/references are unique. Allocation has nullable ReleasedAt; SQL Server filtered unique index on ContainerId WHERE ReleasedAt IS NULL prevents simultaneous active allocation. Mutable operational entities use rowversion. Port and voyage relationships use restricted deletion. Cargo weight uses decimal precision; coordinates use doubles; timestamps use UTC DateTimeOffset.

## API modules

`/api/customers`, `/api/ports`, `/api/shipments`, `/api/containers`, `/api/vessels`, `/api/voyages`, `/api/alerts`, `/api/dashboard`, `/api/analytics`.

Commands: assign voyage, allocate/release container, transition shipment status, simulate voyage delay, acknowledge/resolve alerts, evaluate rules. List endpoints use bounded pagination and filters. Invalid input returns 400, missing record 404, state/concurrency conflict 409.

## State workflow

Draft → Booked → ContainerAllocated → InTransit → Arrived → Delivered. Draft/Booked/ContainerAllocated may cancel. InTransit may delay; Delayed may resume or arrive. Delivery/cancellation releases allocations transactionally. Voyage assignment requires matching ports and a non-completed voyage. Allocation requires a booked shipment, matching origin, available container and sufficient capacity. Simulation delays add positive bounded hours, update voyage ETA, add history for affected shipments and generate alerts atomically.

## Critical risks

SQL Server runtime and GitHub creation permissions require real environment validation. Concurrent allocation must be tested against SQL Server, not an in-memory substitute. Hosting must support the complete stack without payment risk. A public demo must contain synthetic data only, with destructive reset disabled unless explicitly enabled in an isolated demo environment.
