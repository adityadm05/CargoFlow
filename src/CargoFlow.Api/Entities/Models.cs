namespace CargoFlow.Api.Entities;

public enum ShipmentStatus
{
    Draft,
    Booked,
    ContainerAllocated,
    InTransit,
    Arrived,
    Delivered,
    Delayed,
    Cancelled,
}

public enum ContainerStatus
{
    Available,
    Allocated,
    InTransit,
    UnderMaintenance,
    Unavailable,
}

public abstract class Record
{
    public int Id { get; set; }
}

public class Customer : Record
{
    public string Name { get; set; } = "";
    public string Email { get; set; } = "";
    public string Company { get; set; } = "";
}

public class Port : Record
{
    public string Code { get; set; } = "";
    public string Name { get; set; } = "";
    public string Country { get; set; } = "";
    public double Latitude { get; set; }
    public double Longitude { get; set; }
}

public class Vessel : Record
{
    public string Name { get; set; } = "";
    public string Reference { get; set; } = "";
    public int CapacityTeu { get; set; }
    public string Status { get; set; } = "Active";
}

public class Voyage : Record
{
    public string Reference { get; set; } = "";
    public int VesselId { get; set; }
    public Vessel Vessel { get; set; } = null!;
    public int OriginPortId { get; set; }
    public Port OriginPort { get; set; } = null!;
    public int DestinationPortId { get; set; }
    public Port DestinationPort { get; set; } = null!;
    public DateTimeOffset Departure { get; set; }
    public DateTimeOffset OriginalEta { get; set; }
    public DateTimeOffset Eta { get; set; }
    public string RouteJson { get; set; } = "[]";
    public string Status { get; set; } = "Scheduled";
    public byte[] Version { get; set; } = [];
}

public class Shipment : Record
{
    public string Reference { get; set; } = "";
    public int CustomerId { get; set; }
    public Customer Customer { get; set; } = null!;
    public string Cargo { get; set; } = "";
    public decimal WeightKg { get; set; }
    public int RequiredContainers { get; set; } = 1;
    public int OriginPortId { get; set; }
    public Port OriginPort { get; set; } = null!;
    public int DestinationPortId { get; set; }
    public Port DestinationPort { get; set; } = null!;
    public int? VoyageId { get; set; }
    public Voyage? Voyage { get; set; }
    public ShipmentStatus Status { get; set; }
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
    public byte[] Version { get; set; } = [];
    public List<ShipmentContainerAllocation> Allocations { get; set; } = [];
    public List<ShipmentStatusHistory> History { get; set; } = [];
}

public class Container : Record
{
    public string Number { get; set; } = "";
    public string Type { get; set; } = "40HC";
    public string Ownership { get; set; } = "Owned";
    public int CurrentPortId { get; set; }
    public Port CurrentPort { get; set; } = null!;
    public ContainerStatus Status { get; set; }
    public byte[] Version { get; set; } = [];
    public List<ShipmentContainerAllocation> Allocations { get; set; } = [];
}

public class ShipmentContainerAllocation : Record
{
    public int ShipmentId { get; set; }
    public Shipment Shipment { get; set; } = null!;
    public int ContainerId { get; set; }
    public Container Container { get; set; } = null!;
    public DateTimeOffset AllocatedAt { get; set; } = DateTimeOffset.UtcNow;
    public DateTimeOffset? ReleasedAt { get; set; }
}

public class ShipmentStatusHistory : Record
{
    public int ShipmentId { get; set; }
    public Shipment Shipment { get; set; } = null!;
    public ShipmentStatus Status { get; set; }
    public string Description { get; set; } = "";
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
}

public class Alert : Record
{
    public string RuleKey { get; set; } = "";
    public string Title { get; set; } = "";
    public string Description { get; set; } = "";
    public string Severity { get; set; } = "Warning";
    public int? ShipmentId { get; set; }
    public Shipment? Shipment { get; set; }
    public int? VoyageId { get; set; }
    public Voyage? Voyage { get; set; }
    public int? ContainerId { get; set; }
    public Container? Container { get; set; }
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
    public DateTimeOffset? AcknowledgedAt { get; set; }
    public DateTimeOffset? ResolvedAt { get; set; }
    public byte[] Version { get; set; } = [];
}
