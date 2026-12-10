using System.Text.Json;
using CargoFlow.Api.Contracts;
using CargoFlow.Api.Data;
using CargoFlow.Api.Entities;
using Microsoft.EntityFrameworkCore;

namespace CargoFlow.Api.Services;

public class QueryService(CargoFlowDbContext db)
{
    public IQueryable<ShipmentDto> Shipments() =>
        db
            .Shipments.AsNoTracking()
            .Select(s => new ShipmentDto
            {
                Id = s.Id,
                Reference = s.Reference,
                Cargo = s.Cargo,
                WeightKg = s.WeightKg,
                RequiredContainers = s.RequiredContainers,
                CustomerId = s.CustomerId,
                Customer = s.Customer.Company,
                OriginPortId = s.OriginPortId,
                Origin = s.OriginPort.Name,
                DestinationPortId = s.DestinationPortId,
                Destination = s.DestinationPort.Name,
                Status = s.Status.ToString(),
                VoyageId = s.VoyageId,
                Voyage = s.Voyage == null ? null : s.Voyage.Reference,
                Eta = s.Voyage == null ? null : s.Voyage.Eta,
                CreatedAt = s.CreatedAt,
                AllocatedContainers = s.Allocations.Count(a => a.ReleasedAt == null),
            });

    public IQueryable<ContainerDto> Containers() =>
        db
            .Containers.AsNoTracking()
            .Select(c => new ContainerDto
            {
                Id = c.Id,
                Number = c.Number,
                Type = c.Type,
                Ownership = c.Ownership,
                CurrentPortId = c.CurrentPortId,
                Location = c.CurrentPort.Name,
                Status = c.Status.ToString(),
                ShipmentId = c
                    .Allocations.Where(a => a.ReleasedAt == null)
                    .Select(a => (int?)a.ShipmentId)
                    .FirstOrDefault(),
                Shipment = c
                    .Allocations.Where(a => a.ReleasedAt == null)
                    .Select(a => a.Shipment.Reference)
                    .FirstOrDefault(),
            });

    public IQueryable<AlertDto> Alerts() =>
        db
            .Alerts.AsNoTracking()
            .Select(a => new AlertDto
            {
                Id = a.Id,
                Title = a.Title,
                Description = a.Description,
                Severity = a.Severity,
                ShipmentId = a.ShipmentId,
                VoyageId = a.VoyageId,
                CreatedAt = a.CreatedAt,
                AcknowledgedAt = a.AcknowledgedAt,
                ResolvedAt = a.ResolvedAt,
            });

    public async Task<List<VoyageDto>> Voyages(CancellationToken ct)
    {
        var voyages = await db
            .Voyages.AsNoTracking()
            .Include(x => x.Vessel)
            .Include(x => x.OriginPort)
            .Include(x => x.DestinationPort)
            .OrderBy(x => x.Eta)
            .Take(500)
            .ToListAsync(ct);
        return voyages
            .Select(v =>
            {
                var route = JsonSerializer.Deserialize<double[][]>(v.RouteJson) ?? [];
                var duration = (v.Eta - v.Departure).TotalSeconds;
                var p = Math.Clamp(
                    (DateTimeOffset.UtcNow - v.Departure).TotalSeconds / Math.Max(duration, 1),
                    0,
                    1
                );
                return new VoyageDto(
                    v.Id,
                    v.Reference,
                    v.VesselId,
                    v.Vessel.Name,
                    v.Vessel.CapacityTeu,
                    v.OriginPortId,
                    v.OriginPort.Name,
                    v.DestinationPortId,
                    v.DestinationPort.Name,
                    v.Departure,
                    v.Eta,
                    v.OriginalEta,
                    v.Status,
                    route,
                    p,
                    Position(route, p)
                );
            })
            .ToList();
    }

    public static double[] Position(double[][] route, double progress)
    {
        if (route.Length < 2)
            return route.FirstOrDefault() ?? [0, 0];
        var f = Math.Clamp(progress, 0, 1) * (route.Length - 1);
        var i = Math.Min((int)f, route.Length - 2);
        var t = f - i;
        return
        [
            route[i][0] + (route[i + 1][0] - route[i][0]) * t,
            route[i][1] + (route[i + 1][1] - route[i][1]) * t,
        ];
    }

    public async Task<object> Dashboard(CancellationToken ct)
    {
        var shipments = await db
            .Shipments.AsNoTracking()
            .Select(x => new { x.Status, x.CreatedAt })
            .ToListAsync(ct);
        var containers = await db.Containers.AsNoTracking().Select(x => x.Status).ToListAsync(ct);
        var voyages = await Voyages(ct);
        var now = DateTimeOffset.UtcNow;
        var months = Enumerable
            .Range(0, 6)
            .Select(i =>
                new DateTimeOffset(now.Year, now.Month, 1, 0, 0, 0, TimeSpan.Zero).AddMonths(i - 5)
            )
            .ToList();
        return new
        {
            totalShipments = shipments.Count,
            activeShipments = shipments.Count(x => WorkflowRules.IsActive(x.Status)),
            containersAvailable = containers.Count(x => x == ContainerStatus.Available),
            containersAllocated = containers.Count(x =>
                x is ContainerStatus.Allocated or ContainerStatus.InTransit
            ),
            activeVoyages = voyages.Count(x => x.Status != "Completed"),
            delayedShipments = shipments.Count(x => x.Status == ShipmentStatus.Delayed),
            unresolvedAlerts = await db.Alerts.CountAsync(x => x.ResolvedAt == null, ct),
            shipmentActivity = months.Select(m => new
            {
                label = m.ToString("MMM"),
                value = shipments.Count(x => x.CreatedAt >= m && x.CreatedAt < m.AddMonths(1)),
                delayed = shipments.Count(x =>
                    x.CreatedAt >= m
                    && x.CreatedAt < m.AddMonths(1)
                    && x.Status == ShipmentStatus.Delayed
                ),
            }),
            statusDistribution = shipments
                .GroupBy(x => x.Status)
                .Select(g => new { name = g.Key.ToString(), value = g.Count() }),
            containerUtilization = containers
                .GroupBy(x => x)
                .Select(g => new { name = g.Key.ToString(), value = g.Count() }),
            recentShipments = await Shipments()
                .OrderByDescending(x => x.CreatedAt)
                .Take(6)
                .ToListAsync(ct),
            recentActivity = await db
                .History.AsNoTracking()
                .OrderByDescending(x => x.CreatedAt)
                .Take(8)
                .Select(x => new
                {
                    x.Id,
                    x.ShipmentId,
                    shipment = x.Shipment.Reference,
                    x.Description,
                    x.CreatedAt,
                })
                .ToListAsync(ct),
            upcomingArrivals = voyages.Where(v => v.Eta >= now && v.Status != "Completed").Take(4),
            alerts = await Alerts()
                .Where(x => x.ResolvedAt == null)
                .OrderByDescending(x => x.CreatedAt)
                .Take(4)
                .ToListAsync(ct),
            voyages,
            voyagePerformance = new
            {
                onTime = voyages.Count(v => v.Eta <= v.OriginalEta),
                delayed = voyages.Count(v => v.Eta > v.OriginalEta),
                averageDelayHours = voyages.Count == 0
                    ? 0
                    : voyages.Average(v => (v.Eta - v.OriginalEta).TotalHours),
            },
        };
    }
}
