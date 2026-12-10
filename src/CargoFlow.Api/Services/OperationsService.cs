using System.Data;
using CargoFlow.Api.Contracts;
using CargoFlow.Api.Data;
using CargoFlow.Api.Entities;
using Microsoft.EntityFrameworkCore;
using static CargoFlow.Api.Services.WorkflowRules;

namespace CargoFlow.Api.Services;

public class OperationsService(CargoFlowDbContext db, ILogger<OperationsService> logger)
{
    public async Task<Shipment> Shipment(int id, CancellationToken ct) =>
        await db
            .Shipments.Include(x => x.Allocations)
                .ThenInclude(x => x.Container)
            .SingleOrDefaultAsync(x => x.Id == id, ct)
        ?? throw new OperationalException(404, "Shipment not found.");

    private void Event(Shipment s, string text) =>
        db.History.Add(
            new()
            {
                Shipment = s,
                Status = s.Status,
                Description = text,
            }
        );

    private async Task Validate(ShipmentRequest r, CancellationToken ct)
    {
        Ensure(
            r.OriginPortId != r.DestinationPortId,
            "Choose different origin and destination ports.",
            400
        );
        Ensure(
            await db.Customers.AnyAsync(x => x.Id == r.CustomerId, ct),
            "Customer not found.",
            400
        );
        Ensure(
            await db.Ports.CountAsync(
                x => x.Id == r.OriginPortId || x.Id == r.DestinationPortId,
                ct
            ) == 2,
            "Port not found.",
            400
        );
    }

    public async Task<int> Create(ShipmentRequest r, CancellationToken ct)
    {
        await Validate(r, ct);
        var s = new Shipment
        {
            Reference = "CF-" + Guid.NewGuid().ToString("N")[..10].ToUpperInvariant(),
            Cargo = r.Cargo.Trim(),
            WeightKg = r.WeightKg,
            RequiredContainers = r.RequiredContainers,
            CustomerId = r.CustomerId,
            OriginPortId = r.OriginPortId,
            DestinationPortId = r.DestinationPortId,
        };
        db.Shipments.Add(s);
        Event(s, "Shipment created");
        await db.SaveChangesAsync(ct);
        logger.LogInformation("Created shipment {ShipmentId}", s.Id);
        return s.Id;
    }

    public async Task Edit(int id, ShipmentRequest r, CancellationToken ct)
    {
        var s = await Shipment(id, ct);
        Ensure(s.Status == ShipmentStatus.Draft, "Only draft shipments can be edited.");
        await Validate(r, ct);
        s.Cargo = r.Cargo.Trim();
        s.WeightKg = r.WeightKg;
        s.RequiredContainers = r.RequiredContainers;
        s.CustomerId = r.CustomerId;
        s.OriginPortId = r.OriginPortId;
        s.DestinationPortId = r.DestinationPortId;
        Event(s, "Shipment information updated");
        await db.SaveChangesAsync(ct);
    }

    public async Task Assign(int id, int voyageId, CancellationToken ct)
    {
        var s = await Shipment(id, ct);
        Ensure(
            s.Status is ShipmentStatus.Draft or ShipmentStatus.Booked,
            "Voyage assignment is allowed before allocation."
        );
        var v = await db.Voyages.FindAsync([voyageId], ct)
            ?? throw new OperationalException(404, "Voyage not found.");
        Ensure(
            v.OriginPortId == s.OriginPortId && v.DestinationPortId == s.DestinationPortId,
            "Voyage must match the shipment route."
        );
        Ensure(
            v.Status == "Scheduled" && v.Departure > DateTimeOffset.UtcNow,
            "Select an upcoming scheduled voyage."
        );
        s.VoyageId = v.Id;
        s.Status = ShipmentStatus.Booked;
        Event(s, $"Booking confirmed · voyage {v.Reference} assigned");
        await db.SaveChangesAsync(ct);
    }

    public async Task Allocate(int id, int containerId, CancellationToken ct)
    {
        await using var tx = await db.Database.BeginTransactionAsync(
            IsolationLevel.Serializable,
            ct
        );
        var s = await Shipment(id, ct);
        Ensure(
            s.Status is ShipmentStatus.Booked or ShipmentStatus.ContainerAllocated,
            "Assign a voyage before allocating containers."
        );
        Ensure(s.VoyageId != null, "A voyage is required.");
        Ensure(
            s.Allocations.Count(x => x.ReleasedAt == null) < s.RequiredContainers,
            "All requested containers are already allocated."
        );
        var c = await db.Containers.SingleOrDefaultAsync(x => x.Id == containerId, ct)
            ?? throw new OperationalException(404, "Container not found.");
        Ensure(
            c.Status == ContainerStatus.Available
                && !await db.Allocations.AnyAsync(
                    x => x.ContainerId == containerId && x.ReleasedAt == null,
                    ct
                ),
            "Container is already reserved or unavailable."
        );
        Ensure(c.CurrentPortId == s.OriginPortId, "Container must be at the origin port.");
        var voyage = await db
            .Voyages.Include(x => x.Vessel)
            .SingleAsync(x => x.Id == s.VoyageId, ct);
        Ensure(
            voyage.Status == "Scheduled" && voyage.Departure > DateTimeOffset.UtcNow,
            "Voyage is no longer open for allocation."
        );
        var used = await db
            .Allocations.Where(x => x.ReleasedAt == null && x.Shipment.VoyageId == voyage.Id)
            .SumAsync(x => x.Container.Type == "20GP" ? 1 : 2, ct);
        Ensure(
            used + (c.Type == "20GP" ? 1 : 2) <= voyage.Vessel.CapacityTeu,
            "Voyage capacity would be exceeded."
        );
        var allocatedCount = s.Allocations.Count(x => x.ReleasedAt == null) + 1;
        db.Allocations.Add(new() { Shipment = s, Container = c });
        c.Status = ContainerStatus.Allocated;
        if (allocatedCount >= s.RequiredContainers)
            s.Status = ShipmentStatus.ContainerAllocated;
        Event(s, $"Container {c.Number} allocated");
        await db.SaveChangesAsync(ct);
        await tx.CommitAsync(ct);
    }

    public async Task Transition(int id, ShipmentStatus status, CancellationToken ct)
    {
        await using var tx = await db.Database.BeginTransactionAsync(ct);
        var s = await Shipment(id, ct);
        Ensure(CanTransition(s.Status, status), $"Cannot transition from {s.Status} to {status}.");
        if (status == ShipmentStatus.Booked)
            Ensure(s.VoyageId != null, "Assign a voyage to confirm booking.");
        if (status == ShipmentStatus.InTransit)
            Ensure(
                s.VoyageId != null
                    && s.Allocations.Count(x => x.ReleasedAt == null) == s.RequiredContainers,
                "A voyage and all containers are required before departure."
            );
        s.Status = status;
        foreach (var a in s.Allocations.Where(x => x.ReleasedAt == null))
        {
            if (status == ShipmentStatus.InTransit)
                a.Container.Status = ContainerStatus.InTransit;
            if (status == ShipmentStatus.Arrived)
                a.Container.CurrentPortId = s.DestinationPortId;
            if (status is ShipmentStatus.Delivered or ShipmentStatus.Cancelled)
            {
                a.ReleasedAt = DateTimeOffset.UtcNow;
                a.Container.Status = ContainerStatus.Available;
            }
        }
        Event(s, $"Shipment status changed to {status}");
        await db.SaveChangesAsync(ct);
        await tx.CommitAsync(ct);
    }

    public async Task Delay(int id, DelayRequest r, CancellationToken ct)
    {
        await using var tx = await db.Database.BeginTransactionAsync(ct);
        var v = await db.Voyages.FindAsync([id], ct)
            ?? throw new OperationalException(404, "Voyage not found.");
        Ensure(v.Status != "Completed", "Completed voyages cannot be delayed.");
        v.Eta = DelayedEta(v.Eta, r.Hours);
        v.Status = v.Status == "Scheduled" ? "Scheduled" : "Delayed";
        var shipments = await db
            .Shipments.Where(x =>
                x.VoyageId == id
                && x.Status != ShipmentStatus.Delivered
                && x.Status != ShipmentStatus.Cancelled
                && x.Status != ShipmentStatus.Arrived
            )
            .ToListAsync(ct);
        foreach (var s in shipments)
        {
            if (s.Status == ShipmentStatus.InTransit)
                s.Status = ShipmentStatus.Delayed;
            Event(s, $"Simulated vessel delay +{r.Hours}h · {r.Reason} · ETA {v.Eta:u}");
        }
        var key = $"voyage-delay:{id}";
        var a = await db.Alerts.SingleOrDefaultAsync(
            x => x.RuleKey == key && x.ResolvedAt == null,
            ct
        );
        if (a == null)
            db.Alerts.Add(
                new()
                {
                    RuleKey = key,
                    Title = $"ETA changed · {v.Reference}",
                    Description =
                        $"SIMULATION: +{r.Hours} hours. {r.Reason}. {shipments.Count} shipments affected.",
                    Severity = "Critical",
                    VoyageId = id,
                }
            );
        else
        {
            a.Description =
                $"SIMULATION: additional {r.Hours} hours. {r.Reason}. ETA {v.Eta:u}. {shipments.Count} shipments affected.";
            a.AcknowledgedAt = null;
        }
        await db.SaveChangesAsync(ct);
        await tx.CommitAsync(ct);
    }

    public async Task EvaluateAlerts(CancellationToken ct)
    {
        await using var tx = await db.Database.BeginTransactionAsync(
            IsolationLevel.Serializable,
            ct
        );
        var keys = await db
            .Alerts.Where(x => x.ResolvedAt == null)
            .Select(x => x.RuleKey)
            .ToListAsync(ct);
        var now = DateTimeOffset.UtcNow;
        void Add(
            string key,
            string title,
            string description,
            string severity = "Warning",
            int? shipment = null,
            int? voyage = null
        )
        {
            if (keys.Contains(key))
                return;
            keys.Add(key);
            db.Alerts.Add(
                new()
                {
                    RuleKey = key,
                    Title = title,
                    Description = description,
                    Severity = severity,
                    ShipmentId = shipment,
                    VoyageId = voyage,
                }
            );
        }
        foreach (
            var s in await db
                .Shipments.Where(x =>
                    x.Status == ShipmentStatus.Booked
                    && !x.Allocations.Any(a => a.ReleasedAt == null)
                )
                .ToListAsync(ct)
        )
            Add(
                $"missing-container:{s.Id}",
                "Container allocation required",
                $"{s.Reference} is booked and waiting for equipment.",
                shipment: s.Id
            );
        foreach (
            var s in await db
                .Shipments.Where(x =>
                    x.Status == ShipmentStatus.Draft && x.CreatedAt < now.AddDays(-1)
                )
                .ToListAsync(ct)
        )
            Add(
                $"draft:{s.Id}",
                "Booking information incomplete",
                $"{s.Reference} is still a draft; assign a voyage.",
                "Info",
                s.Id
            );
        foreach (
            var v in await db
                .Voyages.Where(x =>
                    x.Status != "Completed" && x.Eta >= now && x.Eta <= now.AddHours(48)
                )
                .ToListAsync(ct)
        )
            Add(
                $"arrival:{v.Id}",
                "Vessel approaching arrival",
                $"{v.Reference} is due within 48 hours.",
                "Info",
                voyage: v.Id
            );
        if (await db.Containers.CountAsync(x => x.Status == ContainerStatus.Available, ct) < 5)
            Add(
                "low-inventory",
                "Available equipment is low",
                "Fewer than five containers are available."
            );
        await db.SaveChangesAsync(ct);
        await tx.CommitAsync(ct);
    }

    public async Task AlertAction(int id, bool resolve, CancellationToken ct)
    {
        var a = await db.Alerts.FindAsync([id], ct)
            ?? throw new OperationalException(404, "Alert not found.");
        if (a.ResolvedAt != null)
            return;
        a.AcknowledgedAt ??= DateTimeOffset.UtcNow;
        if (resolve)
            a.ResolvedAt = DateTimeOffset.UtcNow;
        var ids = await db
            .Shipments.Where(s =>
                s.Id == a.ShipmentId || (a.VoyageId != null && s.VoyageId == a.VoyageId)
            )
            .ToListAsync(ct);
        foreach (var s in ids)
            Event(s, $"Alert {(resolve ? "resolved" : "acknowledged")} · {a.Title}");
        await db.SaveChangesAsync(ct);
    }
}
