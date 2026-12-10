using CargoFlow.Api.Entities;
using CargoFlow.Api.Services;

namespace CargoFlow.Tests;

public class WorkflowRulesTests
{
    [Theory]
    [InlineData(ShipmentStatus.Draft, ShipmentStatus.Delivered, false)]
    [InlineData(ShipmentStatus.Booked, ShipmentStatus.InTransit, false)]
    [InlineData(ShipmentStatus.ContainerAllocated, ShipmentStatus.InTransit, true)]
    [InlineData(ShipmentStatus.InTransit, ShipmentStatus.Delayed, true)]
    [InlineData(ShipmentStatus.Delayed, ShipmentStatus.Arrived, true)]
    [InlineData(ShipmentStatus.Arrived, ShipmentStatus.Delivered, true)]
    [InlineData(ShipmentStatus.Delivered, ShipmentStatus.InTransit, false)]
    [InlineData(ShipmentStatus.Cancelled, ShipmentStatus.Booked, false)]
    public void Lifecycle_enforces_operational_order(
        ShipmentStatus from,
        ShipmentStatus to,
        bool allowed
    ) => Assert.Equal(allowed, WorkflowRules.CanTransition(from, to));

    [Fact]
    public void Delay_adds_hours_across_month_boundary()
    {
        var eta = new DateTimeOffset(2026, 12, 31, 22, 0, 0, TimeSpan.Zero);
        Assert.Equal(
            new DateTimeOffset(2027, 1, 1, 10, 0, 0, TimeSpan.Zero),
            WorkflowRules.DelayedEta(eta, 12)
        );
    }

    [Theory]
    [InlineData(0)]
    [InlineData(-1)]
    [InlineData(169)]
    public void Invalid_delays_rejected(int hours) =>
        Assert.Throws<OperationalException>(() =>
            WorkflowRules.DelayedEta(DateTimeOffset.UtcNow, hours)
        );

    [Theory]
    [InlineData(ShipmentStatus.Delivered, false)]
    [InlineData(ShipmentStatus.Cancelled, false)]
    [InlineData(ShipmentStatus.Delayed, true)]
    public void Terminal_shipments_not_active(ShipmentStatus status, bool active) =>
        Assert.Equal(active, WorkflowRules.IsActive(status));

    [Fact]
    public void Route_interpolation_preserves_endpoints()
    {
        double[][] route =
        [
            [72, 19],
            [40, 20],
            [4, 52],
        ];
        Assert.Equal(route[0], QueryService.Position(route, 0));
        Assert.Equal(route[2], QueryService.Position(route, 1));
        Assert.Equal(new double[] { 56, 19.5 }, QueryService.Position(route, .25));
    }
}
