using CargoFlow.Api.Entities;

namespace CargoFlow.Api.Services;

public class OperationalException(int status, string message) : Exception(message)
{
    public int Status { get; } = status;
}

public static class WorkflowRules
{
    public static bool IsActive(ShipmentStatus s) =>
        s is not (ShipmentStatus.Delivered or ShipmentStatus.Cancelled);

    public static void Ensure(bool condition, string message, int status = 409)
    {
        if (!condition)
            throw new OperationalException(status, message);
    }

    public static bool CanTransition(ShipmentStatus from, ShipmentStatus to) =>
        (from, to) switch
        {
            (ShipmentStatus.Draft, ShipmentStatus.Booked or ShipmentStatus.Cancelled) => true,
            (ShipmentStatus.Booked, ShipmentStatus.Cancelled) => true,
            (
                ShipmentStatus.ContainerAllocated,
                ShipmentStatus.InTransit
                    or ShipmentStatus.Cancelled
            ) => true,
            (ShipmentStatus.InTransit, ShipmentStatus.Delayed or ShipmentStatus.Arrived) => true,
            (ShipmentStatus.Delayed, ShipmentStatus.InTransit or ShipmentStatus.Arrived) => true,
            (ShipmentStatus.Arrived, ShipmentStatus.Delivered) => true,
            _ => false,
        };

    public static DateTimeOffset DelayedEta(DateTimeOffset eta, int hours)
    {
        Ensure(hours is >= 1 and <= 168, "Delay must be between 1 and 168 hours.", 400);
        return eta.AddHours(hours);
    }
}
