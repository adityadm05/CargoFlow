using CargoFlow.Api.Contracts;
using CargoFlow.Api.Data;
using CargoFlow.Api.Entities;
using CargoFlow.Api.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace CargoFlow.Api.Controllers;

[ApiController, Route("api/shipments")]
public class ShipmentsController(CargoFlowDbContext db, OperationsService ops, QueryService query)
    : ControllerBase
{
    [HttpGet]
    public async Task<object> List(
        CancellationToken ct,
        string? search = null,
        ShipmentStatus? status = null,
        int? origin = null,
        int? destination = null,
        int? customer = null,
        int page = 1,
        int pageSize = 20
    )
    {
        page = Math.Max(1, page);
        pageSize = Math.Clamp(pageSize, 1, 100);
        var q = db.Shipments.AsNoTracking().AsQueryable();
        if (!string.IsNullOrWhiteSpace(search))
            q = q.Where(x =>
                x.Reference.Contains(search)
                || x.Cargo.Contains(search)
                || x.Customer.Company.Contains(search)
            );
        if (status != null)
            q = q.Where(x => x.Status == status);
        if (origin != null)
            q = q.Where(x => x.OriginPortId == origin);
        if (destination != null)
            q = q.Where(x => x.DestinationPortId == destination);
        if (customer != null)
            q = q.Where(x => x.CustomerId == customer);
        var count = await q.CountAsync(ct);
        var ids = q.OrderByDescending(x => x.CreatedAt)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(x => x.Id);
        return new Page<ShipmentDto>(
            await query
                .Shipments()
                .Where(x => ids.Contains(x.Id))
                .OrderByDescending(x => x.CreatedAt)
                .ToListAsync(ct),
            count,
            page,
            pageSize
        );
    }

    [HttpGet("{id:int}")]
    public async Task<object> Detail(int id, CancellationToken ct)
    {
        var s = await query.Shipments().SingleOrDefaultAsync(x => x.Id == id, ct)
            ?? throw new OperationalException(404, "Shipment not found.");
        return new
        {
            shipment = s,
            containers = await query.Containers().Where(x => x.ShipmentId == id).ToListAsync(ct),
            timeline = await db
                .History.AsNoTracking()
                .Where(x => x.ShipmentId == id)
                .OrderByDescending(x => x.CreatedAt)
                .Select(x => new
                {
                    x.Id,
                    x.Description,
                    status = x.Status.ToString(),
                    x.CreatedAt,
                })
                .ToListAsync(ct),
        };
    }

    [HttpPost]
    public async Task<IActionResult> Create(ShipmentRequest r, CancellationToken ct)
    {
        var id = await ops.Create(r, ct);
        return CreatedAtAction(nameof(Detail), new { id }, new { id });
    }

    [HttpPut("{id:int}")]
    public async Task<IActionResult> Edit(int id, ShipmentRequest r, CancellationToken ct)
    {
        await ops.Edit(id, r, ct);
        return NoContent();
    }

    [HttpPost("{id:int}/voyage")]
    public async Task<IActionResult> Assign(int id, AssignVoyageRequest r, CancellationToken ct)
    {
        await ops.Assign(id, r.VoyageId, ct);
        return NoContent();
    }

    [HttpPost("{id:int}/containers")]
    public async Task<IActionResult> Allocate(int id, AllocateRequest r, CancellationToken ct)
    {
        await ops.Allocate(id, r.ContainerId, ct);
        return NoContent();
    }

    [HttpPost("{id:int}/status")]
    public async Task<IActionResult> Status(int id, TransitionRequest r, CancellationToken ct)
    {
        await ops.Transition(id, r.Status, ct);
        return NoContent();
    }
}
