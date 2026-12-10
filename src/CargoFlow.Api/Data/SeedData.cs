using System.Text.Json;
using CargoFlow.Api.Entities;
using Microsoft.EntityFrameworkCore;

namespace CargoFlow.Api.Data;

public static class SeedData
{
    public static async Task Initialize(CargoFlowDbContext db)
    {
        await db.Database.MigrateAsync();
        await using var tx = await db.Database.BeginTransactionAsync(
            System.Data.IsolationLevel.Serializable
        );
        if (await db.Ports.AnyAsync())
            return;
        var now = DateTimeOffset.UtcNow;
        Port[] ports =
        [
            new()
            {
                Code = "INBOM",
                Name = "Mumbai",
                Country = "India",
                Latitude = 18.95,
                Longitude = 72.95,
            },
            new()
            {
                Code = "NLRTM",
                Name = "Rotterdam",
                Country = "Netherlands",
                Latitude = 51.92,
                Longitude = 4.48,
            },
            new()
            {
                Code = "SGSIN",
                Name = "Singapore",
                Country = "Singapore",
                Latitude = 1.26,
                Longitude = 103.84,
            },
            new()
            {
                Code = "CNSHA",
                Name = "Shanghai",
                Country = "China",
                Latitude = 31.23,
                Longitude = 121.49,
            },
            new()
            {
                Code = "AEJEA",
                Name = "Jebel Ali",
                Country = "UAE",
                Latitude = 25,
                Longitude = 55.06,
            },
        ];
        Customer[] customers =
        [
            new()
            {
                Name = "Aarav Shah",
                Company = "Meridian Textiles",
                Email = "operations@meridian.example",
            },
            new()
            {
                Name = "Lena de Vries",
                Company = "Northstar Trading",
                Email = "logistics@northstar.example",
            },
            new()
            {
                Name = "Wei Chen",
                Company = "Pacific Components",
                Email = "cargo@pacific.example",
            },
            new()
            {
                Name = "Fatima Noor",
                Company = "Gulf Industrial Supply",
                Email = "supply@gulf.example",
            },
        ];
        Vessel[] vessels =
        [
            new()
            {
                Name = "Ocean Meridian",
                Reference = "DEMO-OM-01",
                CapacityTeu = 4200,
            },
            new()
            {
                Name = "Atlantic Pioneer",
                Reference = "DEMO-AP-02",
                CapacityTeu = 6800,
            },
            new()
            {
                Name = "Pacific Horizon",
                Reference = "DEMO-PH-03",
                CapacityTeu = 5400,
            },
            new()
            {
                Name = "Coral Navigator",
                Reference = "DEMO-CN-04",
                CapacityTeu = 3200,
            },
        ];
        db.AddRange(ports);
        db.AddRange(customers);
        db.AddRange(vessels);
        await db.SaveChangesAsync();
        var pairs = new[] { (0, 1), (0, 1), (0, 2), (2, 3), (4, 0), (0, 1) };
        var voyages = new List<Voyage>();
        for (var i = 0; i < pairs.Length; i++)
        {
            var (a, b) = pairs[i];
            var dep = now.AddDays(
                i == 0 ? 2
                : i == 5 ? 5
                : -12 + i
            );
            var eta =
                i == 0 ? now.AddDays(24)
                : i == 5 ? now.AddDays(28)
                : now.AddDays(i == 1 ? 1 : 5 + i);
            voyages.Add(
                new()
                {
                    Reference = $"VOY-{now.Year}-{101 + i}",
                    Vessel = vessels[i % 4],
                    OriginPort = ports[a],
                    DestinationPort = ports[b],
                    Departure = dep,
                    Eta = eta,
                    OriginalEta = eta,
                    Status = i is 0 or 5 ? "Scheduled" : "Underway",
                    RouteJson = JsonSerializer.Serialize(RouteCatalog.Between(ports[a], ports[b])),
                }
            );
        }
        db.AddRange(voyages);
        await db.SaveChangesAsync();
        var containers = new List<Container>();
        for (var i = 0; i < 48; i++)
            containers.Add(
                new()
                {
                    Number = $"CGFU{1000000 + i}",
                    Type =
                        i % 4 == 0 ? "20GP"
                        : i % 5 == 0 ? "40RF"
                        : "40HC",
                    Ownership = i % 3 == 0 ? "Partner" : "Owned",
                    CurrentPort = ports[i < 30 ? 0 : i % 5],
                    Status = i > 43 ? ContainerStatus.UnderMaintenance : ContainerStatus.Available,
                }
            );
        db.AddRange(containers);
        string[] cargo =
        [
            "Organic cotton textiles",
            "Precision automotive parts",
            "Consumer electronics",
            "Industrial pump assemblies",
            "Packaged home furnishings",
            "Solar panel components",
        ];
        var activeIndex = 0;
        for (var i = 0; i < 30; i++)
        {
            var status = (ShipmentStatus)(i % 8);
            var v = voyages[i % voyages.Count];
            var s = new Shipment
            {
                Reference = $"CF-{now.Year}-{1001 + i}",
                Customer = customers[i % 4],
                Cargo = cargo[i % 6],
                WeightKg = 8500 + i * 320,
                RequiredContainers = 1,
                OriginPort = v.OriginPort,
                DestinationPort = v.DestinationPort,
                Voyage = status == ShipmentStatus.Draft ? null : v,
                Status = status,
                CreatedAt = now.AddDays(-i * 5),
            };
            db.Shipments.Add(s);
            db.History.Add(
                new()
                {
                    Shipment = s,
                    Status = ShipmentStatus.Draft,
                    Description = "Shipment created",
                    CreatedAt = s.CreatedAt,
                }
            );
            if (status != ShipmentStatus.Draft)
                db.History.Add(
                    new()
                    {
                        Shipment = s,
                        Status = status,
                        Description = $"Demo operation recorded · {status}",
                        CreatedAt = s.CreatedAt.AddHours(2),
                    }
                );
            if (
                status
                is ShipmentStatus.ContainerAllocated
                    or ShipmentStatus.InTransit
                    or ShipmentStatus.Delayed
                    or ShipmentStatus.Arrived
            )
            {
                var c = containers[activeIndex++];
                c.CurrentPort = status == ShipmentStatus.Arrived ? s.DestinationPort : s.OriginPort;
                c.Status = status is ShipmentStatus.InTransit or ShipmentStatus.Delayed
                    ? ContainerStatus.InTransit
                    : ContainerStatus.Allocated;
                db.Allocations.Add(
                    new()
                    {
                        Shipment = s,
                        Container = c,
                        AllocatedAt = s.CreatedAt.AddHours(1),
                    }
                );
            }
        }
        db.Alerts.Add(
            new()
            {
                RuleKey = "seed:congestion",
                Title = "Port congestion advisory",
                Description =
                    "Demo advisory: Rotterdam terminal congestion may affect scheduled arrivals.",
                Severity = "Warning",
                Voyage = voyages[1],
            }
        );
        await db.SaveChangesAsync();
        await tx.CommitAsync();
    }
}
