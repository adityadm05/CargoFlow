using System.ComponentModel.DataAnnotations;
using CargoFlow.Api.Entities;

namespace CargoFlow.Api.Contracts;

public record ShipmentRequest(
    [Required, StringLength(200, MinimumLength = 3)] string Cargo,
    [Range(0.01, 10000000)] decimal WeightKg,
    [Range(1, 100)] int RequiredContainers,
    [Range(1, int.MaxValue)] int CustomerId,
    [Range(1, int.MaxValue)] int OriginPortId,
    [Range(1, int.MaxValue)] int DestinationPortId
);

public record CustomerRequest(
    [Required, StringLength(150, MinimumLength = 2)] string Name,
    [Required, EmailAddress, StringLength(200)] string Email,
    [Required, StringLength(150)] string Company
);

public record AssignVoyageRequest([Range(1, int.MaxValue)] int VoyageId);

public record AllocateRequest([Range(1, int.MaxValue)] int ContainerId);

public record ContainerStateRequest(ContainerStatus Status);

public record TransitionRequest(ShipmentStatus Status);

public record DelayRequest(
    [Range(1, 168)] int Hours,
    [Required, StringLength(250, MinimumLength = 5)] string Reason
);

public record ContainerRequest(
    [Required, RegularExpression("^[A-Z]{4}[0-9]{7}$")] string Number,
    [Required, RegularExpression("^(20GP|40GP|40HC|40RF)$")] string Type,
    [Required, RegularExpression("^(Owned|Partner)$")] string Ownership,
    [Range(1, int.MaxValue)] int CurrentPortId
);

public record VesselRequest(
    [Required, StringLength(150)] string Name,
    [Required, StringLength(50)] string Reference,
    [Range(1, 30000)] int CapacityTeu
);

public record VoyageRequest(
    [Required, StringLength(50)] string Reference,
    [Range(1, int.MaxValue)] int VesselId,
    [Range(1, int.MaxValue)] int OriginPortId,
    [Range(1, int.MaxValue)] int DestinationPortId,
    DateTimeOffset Departure,
    DateTimeOffset Eta
);

public record Page<T>(IReadOnlyList<T> Items, int Total, int PageNumber, int PageSize);

public record ShipmentDto
{
    public int Id { get; init; }
    public string Reference { get; init; } = "";
    public string Cargo { get; init; } = "";
    public decimal WeightKg { get; init; }
    public int RequiredContainers { get; init; }
    public int CustomerId { get; init; }
    public string Customer { get; init; } = "";
    public int OriginPortId { get; init; }
    public string Origin { get; init; } = "";
    public int DestinationPortId { get; init; }
    public string Destination { get; init; } = "";
    public string Status { get; init; } = "";
    public int? VoyageId { get; init; }
    public string? Voyage { get; init; }
    public DateTimeOffset? Eta { get; init; }
    public DateTimeOffset CreatedAt { get; init; }
    public int AllocatedContainers { get; init; }
}

public record ContainerDto
{
    public int Id { get; init; }
    public string Number { get; init; } = "";
    public string Type { get; init; } = "";
    public string Ownership { get; init; } = "";
    public int CurrentPortId { get; init; }
    public string Location { get; init; } = "";
    public string Status { get; init; } = "";
    public int? ShipmentId { get; init; }
    public string? Shipment { get; init; }
}

public record PortDto(
    int Id,
    string Code,
    string Name,
    string Country,
    double Latitude,
    double Longitude
);

public record VoyageDto(
    int Id,
    string Reference,
    int VesselId,
    string Vessel,
    int CapacityTeu,
    int OriginPortId,
    string Origin,
    int DestinationPortId,
    string Destination,
    DateTimeOffset Departure,
    DateTimeOffset Eta,
    DateTimeOffset OriginalEta,
    string Status,
    double[][] Route,
    double Progress,
    double[] Position
);

public record AlertDto
{
    public int Id { get; init; }
    public string Title { get; init; } = "";
    public string Description { get; init; } = "";
    public string Severity { get; init; } = "";
    public int? ShipmentId { get; init; }
    public int? VoyageId { get; init; }
    public DateTimeOffset CreatedAt { get; init; }
    public DateTimeOffset? AcknowledgedAt { get; init; }
    public DateTimeOffset? ResolvedAt { get; init; }
}
