using System.Text.Json;
using CargoFlow.Api.Contracts;
using CargoFlow.Api.Data;
using CargoFlow.Api.Entities;
using CargoFlow.Api.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using static CargoFlow.Api.Services.WorkflowRules;

namespace CargoFlow.Api.Controllers;

[ApiController, Route("api")]
public class OperationsController(
    CargoFlowDbContext db,
    QueryService query,
    OperationsService ops,
    IConfiguration config
) : ControllerBase
{
    [HttpGet("ports")]
    public async Task<object> Ports(CancellationToken ct) =>
        await db
            .Ports.AsNoTracking()
            .OrderBy(x => x.Name)
            .Select(x => new PortDto(x.Id, x.Code, x.Name, x.Country, x.Latitude, x.Longitude))
            .ToListAsync(ct);

    [HttpGet("customers")]
    public async Task<object> Customers(CancellationToken ct) =>
        await db
            .Customers.AsNoTracking()
            .OrderBy(x => x.Company)
            .Take(500)
            .Select(x => new
            {
                x.Id,
                x.Name,
                x.Email,
                x.Company,
            })
            .ToListAsync(ct);

    [HttpPost("customers")]
    public async Task<IActionResult> Customer(CustomerRequest r, CancellationToken ct)
    {
        var c = new Customer
        {
            Name = r.Name.Trim(),
            Email = r.Email.Trim(),
            Company = r.Company.Trim(),
        };
        db.Customers.Add(c);
        await db.SaveChangesAsync(ct);
        return Created($"/api/customers/{c.Id}", new { c.Id });
    }

    [HttpGet("containers")]
    public async Task<object> Containers(
        CancellationToken ct,
        string? search = null,
        ContainerStatus? status = null,
        int? port = null,
        int page = 1,
        int pageSize = 20
    )
    {
        page = Math.Max(1, page);
        pageSize = Math.Clamp(pageSize, 1, 100);
        var ids = db
            .Containers.AsNoTracking()
            .Where(x =>
                (status == null || x.Status == status)
                && (port == null || x.CurrentPortId == port)
                && (search == null || x.Number.Contains(search))
            )
            .Select(x => x.Id);
        var q = query.Containers().Where(x => ids.Contains(x.Id));
        return new Page<ContainerDto>(
            await q.OrderBy(x => x.Number)
                .Skip((page - 1) * pageSize)
                .Take(pageSize)
                .ToListAsync(ct),
            await q.CountAsync(ct),
            page,
            pageSize
        );
    }

    [HttpPost("containers")]
    public async Task<IActionResult> Container(ContainerRequest r, CancellationToken ct)
    {
        Ensure(await db.Ports.AnyAsync(x => x.Id == r.CurrentPortId, ct), "Port not found.", 400);
        var c = new Container
        {
            Number = r.Number,
            Type = r.Type,
            Ownership = r.Ownership,
            CurrentPortId = r.CurrentPortId,
        };
        db.Containers.Add(c);
        await db.SaveChangesAsync(ct);
        return Created($"/api/containers/{c.Id}", new { c.Id });
    }

    [HttpPut("containers/{id:int}/status")]
    public async Task<IActionResult> ContainerStatusChange(
        int id,
        [FromBody] ContainerStateRequest request,
        CancellationToken ct
    )
    {
        var status = request.Status;
        var c = await db.Containers.FindAsync([id], ct)
            ?? throw new OperationalException(404, "Container not found.");
        Ensure(Enum.IsDefined(status), "Unknown status.", 400);
        Ensure(
            status is not (ContainerStatus.Allocated or ContainerStatus.InTransit),
            "Allocate equipment through a shipment."
        );
        Ensure(
            !await db.Allocations.AnyAsync(x => x.ContainerId == id && x.ReleasedAt == null, ct),
            "Release this container by completing or cancelling its shipment."
        );
        c.Status = status;
        await db.SaveChangesAsync(ct);
        return NoContent();
    }

    [HttpGet("vessels")]
    public async Task<object> Vessels(CancellationToken ct) =>
        await db
            .Vessels.AsNoTracking()
            .OrderBy(x => x.Name)
            .Take(500)
            .Select(x => new
            {
                x.Id,
                x.Name,
                x.Reference,
                x.CapacityTeu,
                x.Status,
            })
            .ToListAsync(ct);

    [HttpPost("vessels")]
    public async Task<IActionResult> Vessel(VesselRequest r, CancellationToken ct)
    {
        var v = new Vessel
        {
            Name = r.Name,
            Reference = r.Reference,
            CapacityTeu = r.CapacityTeu,
        };
        db.Vessels.Add(v);
        await db.SaveChangesAsync(ct);
        return Created($"/api/vessels/{v.Id}", new { v.Id });
    }

    [HttpGet("voyages")]
    public async Task<object> Voyages(
        CancellationToken ct,
        int? origin = null,
        int? destination = null,
        bool available = false
    ) =>
        (await query.Voyages(ct)).Where(v =>
            (origin == null || v.OriginPortId == origin)
            && (destination == null || v.DestinationPortId == destination)
            && (!available || (v.Status == "Scheduled" && v.Departure > DateTimeOffset.UtcNow))
        );

    [HttpPost("voyages")]
    public async Task<IActionResult> Voyage(VoyageRequest r, CancellationToken ct)
    {
        Ensure(
            r.OriginPortId != r.DestinationPortId
                && r.Eta > r.Departure
                && r.Departure > DateTimeOffset.UtcNow,
            "Choose different ports and a future departure followed by arrival.",
            400
        );
        Ensure(await db.Vessels.AnyAsync(x => x.Id == r.VesselId, ct), "Vessel not found.", 400);
        var ports = await db
            .Ports.Where(x => x.Id == r.OriginPortId || x.Id == r.DestinationPortId)
            .ToListAsync(ct);
        Ensure(ports.Count == 2, "Port not found.", 400);
        var a = ports.Single(x => x.Id == r.OriginPortId);
        var b = ports.Single(x => x.Id == r.DestinationPortId);
        var v = new Voyage
        {
            Reference = r.Reference,
            VesselId = r.VesselId,
            OriginPortId = a.Id,
            DestinationPortId = b.Id,
            Departure = r.Departure,
            Eta = r.Eta,
            OriginalEta = r.Eta,
            RouteJson = JsonSerializer.Serialize(RouteCatalog.Between(a, b)),
        };
        db.Voyages.Add(v);
        await db.SaveChangesAsync(ct);
        return Created($"/api/voyages/{v.Id}", new { v.Id });
    }

    [HttpPost("voyages/{id:int}/delay")]
    public async Task<IActionResult> Delay(int id, DelayRequest r, CancellationToken ct)
    {
        Ensure(config.GetValue<bool>("Demo:Enabled"), "Simulation controls are disabled.", 403);
        await ops.Delay(id, r, ct);
        return NoContent();
    }

    [HttpGet("alerts")]
    public async Task<object> Alerts(
        CancellationToken ct,
        string state = "open",
        int page = 1,
        int pageSize = 20
    )
    {
        page = Math.Max(page, 1);
        pageSize = Math.Clamp(pageSize, 1, 100);
        var q = query
            .Alerts()
            .Where(x =>
                state == "all"
                || (state == "resolved" ? x.ResolvedAt != null : x.ResolvedAt == null)
            );
        return new Page<AlertDto>(
            await q.OrderByDescending(x => x.CreatedAt)
                .Skip((page - 1) * pageSize)
                .Take(pageSize)
                .ToListAsync(ct),
            await q.CountAsync(ct),
            page,
            pageSize
        );
    }

    [HttpPost("alerts/evaluate")]
    public async Task<IActionResult> Evaluate(CancellationToken ct)
    {
        await ops.EvaluateAlerts(ct);
        return NoContent();
    }

    [HttpPost("alerts/{id:int}/acknowledge")]
    public async Task<IActionResult> Acknowledge(int id, CancellationToken ct)
    {
        await ops.AlertAction(id, false, ct);
        return NoContent();
    }

    [HttpPost("alerts/{id:int}/resolve")]
    public async Task<IActionResult> Resolve(int id, CancellationToken ct)
    {
        await ops.AlertAction(id, true, ct);
        return NoContent();
    }

    [HttpGet("dashboard"), HttpGet("analytics")]
    public Task<object> Dashboard(CancellationToken ct) => query.Dashboard(ct);

    [HttpGet("capabilities")]
    public object Capabilities() =>
        new
        {
            simulatedTracking = true,
            demoControls = config.GetValue<bool>("Demo:Enabled"),
            resetEnabled = false,
        };
}
