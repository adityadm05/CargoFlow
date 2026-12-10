using CargoFlow.Api.Entities;
using Microsoft.EntityFrameworkCore;

namespace CargoFlow.Api.Data;

public class CargoFlowDbContext(DbContextOptions<CargoFlowDbContext> options) : DbContext(options)
{
    public DbSet<Customer> Customers => Set<Customer>();
    public DbSet<Port> Ports => Set<Port>();
    public DbSet<Vessel> Vessels => Set<Vessel>();
    public DbSet<Voyage> Voyages => Set<Voyage>();
    public DbSet<Shipment> Shipments => Set<Shipment>();
    public DbSet<Container> Containers => Set<Container>();
    public DbSet<ShipmentContainerAllocation> Allocations => Set<ShipmentContainerAllocation>();
    public DbSet<ShipmentStatusHistory> History => Set<ShipmentStatusHistory>();
    public DbSet<Alert> Alerts => Set<Alert>();

    protected override void OnModelCreating(ModelBuilder b)
    {
        foreach (var entity in b.Model.GetEntityTypes())
        foreach (var p in entity.GetProperties().Where(p => p.ClrType == typeof(string)))
            p.SetMaxLength(300);
        b.Entity<Customer>().HasIndex(x => x.Email).IsUnique();
        b.Entity<Port>().HasIndex(x => x.Code).IsUnique();
        b.Entity<Vessel>().HasIndex(x => x.Reference).IsUnique();
        b.Entity<Voyage>().HasIndex(x => x.Reference).IsUnique();
        b.Entity<Voyage>().Property(x => x.RouteJson).HasMaxLength(8000);
        b.Entity<Voyage>().Property(x => x.Version).IsRowVersion();
        b.Entity<Shipment>().HasIndex(x => x.Reference).IsUnique();
        b.Entity<Shipment>().HasIndex(x => new { x.Status, x.CreatedAt });
        b.Entity<Shipment>().Property(x => x.WeightKg).HasPrecision(18, 2);
        b.Entity<Shipment>().Property(x => x.Version).IsRowVersion();
        b.Entity<Shipment>().Property(x => x.Status).HasConversion<string>().HasMaxLength(30);
        b.Entity<Container>().Property(x => x.Status).HasConversion<string>().HasMaxLength(30);
        b.Entity<Container>().HasIndex(x => x.Number).IsUnique();
        b.Entity<Container>().HasIndex(x => new { x.Status, x.CurrentPortId });
        b.Entity<Container>().Property(x => x.Version).IsRowVersion();
        b.Entity<ShipmentContainerAllocation>()
            .HasIndex(x => x.ContainerId)
            .IsUnique()
            .HasFilter("[ReleasedAt] IS NULL");
        b.Entity<Alert>().HasIndex(x => x.RuleKey).IsUnique().HasFilter("[ResolvedAt] IS NULL");
        b.Entity<Alert>().Property(x => x.Version).IsRowVersion();
        b.Entity<Alert>().Property(x => x.Description).HasMaxLength(2000);
        b.Entity<ShipmentStatusHistory>().Property(x => x.Description).HasMaxLength(2000);
        b.Entity<Alert>().HasIndex(x => x.CreatedAt);
        b.Entity<ShipmentStatusHistory>().HasIndex(x => new { x.ShipmentId, x.CreatedAt });
        b.Entity<ShipmentStatusHistory>().Property(x => x.Status).HasConversion<string>();
        b.Entity<Shipment>()
            .ToTable(t =>
            {
                t.HasCheckConstraint("CK_Shipment_Ports", "[OriginPortId] <> [DestinationPortId]");
                t.HasCheckConstraint("CK_Shipment_Weight", "[WeightKg] > 0");
                t.HasCheckConstraint(
                    "CK_Shipment_Containers",
                    "[RequiredContainers] BETWEEN 1 AND 100"
                );
            });
        b.Entity<Voyage>()
            .ToTable(t =>
            {
                t.HasCheckConstraint("CK_Voyage_Ports", "[OriginPortId] <> [DestinationPortId]");
                t.HasCheckConstraint("CK_Voyage_Eta", "[Eta] > [Departure]");
            });
        foreach (var fk in b.Model.GetEntityTypes().SelectMany(e => e.GetForeignKeys()))
            fk.DeleteBehavior = DeleteBehavior.Restrict;
    }
}
