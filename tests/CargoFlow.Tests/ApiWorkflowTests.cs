using System.Net;
using System.Net.Http.Json;
using CargoFlow.Api.Contracts;
using CargoFlow.Api.Data;
using CargoFlow.Api.Entities;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace CargoFlow.Tests;

public class SqlServerFactAttribute : FactAttribute
{
    public SqlServerFactAttribute()
    {
        if (string.IsNullOrWhiteSpace(Environment.GetEnvironmentVariable("CARGOFLOW_TEST_SQL")))
            Skip =
                "Set CARGOFLOW_TEST_SQL to a SQL Server connection with CREATE DATABASE permission. No substitute database is used.";
    }
}

public class ApiWorkflowTests
{
    private async Task WithDatabase(Func<HttpClient, WebApplicationFactory<Program>, Task> test)
    {
        var cs = new SqlConnectionStringBuilder(
            Environment.GetEnvironmentVariable("CARGOFLOW_TEST_SQL")
        )
        {
            InitialCatalog = "CargoFlow_Test_" + Guid.NewGuid().ToString("N"),
        };
        await using var factory = new WebApplicationFactory<Program>().WithWebHostBuilder(b =>
            b.ConfigureAppConfiguration(
                (_, c) =>
                    c.AddInMemoryCollection(
                        new Dictionary<string, string?>
                        {
                            { "ConnectionStrings:CargoFlow", cs.ConnectionString },
                            { "Seed:Enabled", "true" },
                            { "Demo:Enabled", "true" },
                        }
                    )
            )
        );
        try
        {
            using var client = factory.CreateClient();
            await test(client, factory);
        }
        finally
        {
            await using var db = new CargoFlowDbContext(
                new DbContextOptionsBuilder<CargoFlowDbContext>()
                    .UseSqlServer(cs.ConnectionString)
                    .Options
            );
            await db.Database.EnsureDeletedAsync();
        }
    }

    private static async Task<int> Create(HttpClient c, int required = 1)
    {
        var customers = await c.GetFromJsonAsync<List<CustomerResponse>>("/api/customers");
        var ports = await c.GetFromJsonAsync<List<PortDto>>("/api/ports");
        var response = await c.PostAsJsonAsync(
            "/api/shipments",
            new ShipmentRequest(
                "Test cotton textiles",
                12000,
                required,
                customers![0].Id,
                ports!.Single(p => p.Code == "INBOM").Id,
                ports!.Single(p => p.Code == "NLRTM").Id
            )
        );
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        return (await response.Content.ReadFromJsonAsync<IdResponse>())!.Id;
    }

    private static async Task<VoyageDto> Assign(HttpClient c, int id)
    {
        var v = (await c.GetFromJsonAsync<List<VoyageDto>>("/api/voyages?available=true"))!.First(
            x => x.Origin == "Mumbai" && x.Destination == "Rotterdam"
        );
        Assert.Equal(
            HttpStatusCode.NoContent,
            (
                await c.PostAsJsonAsync(
                    $"/api/shipments/{id}/voyage",
                    new AssignVoyageRequest(v.Id)
                )
            ).StatusCode
        );
        return v;
    }

    private static async Task<ContainerDto> Available(HttpClient c, int port) =>
        (
            await c.GetFromJsonAsync<Page<ContainerDto>>(
                $"/api/containers?status=Available&port={port}"
            )
        )!.Items[0];

    [SqlServerFact]
    public Task Complete_workflow_persists_creation_allocation_delay_alert_and_delivery() =>
        WithDatabase(
            async (c, f) =>
            {
                var id = await Create(c);
                var v = await Assign(c, id);
                var container = await Available(c, v.OriginPortId);
                Assert.Equal(
                    HttpStatusCode.NoContent,
                    (
                        await c.PostAsJsonAsync(
                            $"/api/shipments/{id}/containers",
                            new AllocateRequest(container.Id)
                        )
                    ).StatusCode
                );
                var detail = await c.GetFromJsonAsync<DetailResponse>($"/api/shipments/{id}");
                Assert.Equal("ContainerAllocated", detail!.Shipment.Status);
                Assert.Equal(1, detail.Shipment.AllocatedContainers);
                Assert.Equal(
                    HttpStatusCode.Conflict,
                    (
                        await c.PostAsJsonAsync(
                            $"/api/shipments/{id}/containers",
                            new AllocateRequest(container.Id)
                        )
                    ).StatusCode
                );
                Assert.Equal(
                    HttpStatusCode.NoContent,
                    (
                        await c.PostAsJsonAsync(
                            $"/api/shipments/{id}/status",
                            new TransitionRequest(ShipmentStatus.InTransit)
                        )
                    ).StatusCode
                );
                Assert.Equal(
                    HttpStatusCode.NoContent,
                    (
                        await c.PostAsJsonAsync(
                            $"/api/voyages/{v.Id}/delay",
                            new DelayRequest(12, "Test port congestion")
                        )
                    ).StatusCode
                );
                var updated = (await c.GetFromJsonAsync<List<VoyageDto>>("/api/voyages"))!.Single(
                    x => x.Id == v.Id
                );
                Assert.Equal(v.Eta.AddHours(12), updated.Eta);
                var alert = (await c.GetFromJsonAsync<Page<AlertDto>>("/api/alerts"))!.Items.Single(
                    x => x.VoyageId == v.Id
                );
                Assert.Equal(
                    HttpStatusCode.NoContent,
                    (
                        await c.PostAsJsonAsync($"/api/alerts/{alert.Id}/acknowledge", new { })
                    ).StatusCode
                );
                Assert.Equal(
                    HttpStatusCode.NoContent,
                    (await c.PostAsJsonAsync($"/api/alerts/{alert.Id}/resolve", new { })).StatusCode
                );
                var resolved = (
                    await c.GetFromJsonAsync<Page<AlertDto>>("/api/alerts?state=resolved")
                )!.Items.Single(x => x.Id == alert.Id);
                Assert.NotNull(resolved.AcknowledgedAt);
                Assert.NotNull(resolved.ResolvedAt);
                await c.PostAsJsonAsync(
                    $"/api/shipments/{id}/status",
                    new TransitionRequest(ShipmentStatus.Arrived)
                );
                await c.PostAsJsonAsync(
                    $"/api/shipments/{id}/status",
                    new TransitionRequest(ShipmentStatus.Delivered)
                );
                using var scope = f.Services.CreateScope();
                var db = scope.ServiceProvider.GetRequiredService<CargoFlowDbContext>();
                var saved = await db.Shipments.AsNoTracking().SingleAsync(s => s.Id == id);
                Assert.Equal(ShipmentStatus.Delivered, saved.Status);
                Assert.False(
                    await db.Allocations.AnyAsync(a =>
                        a.ContainerId == container.Id && a.ReleasedAt == null
                    )
                );
                Assert.True(await db.History.CountAsync(h => h.ShipmentId == id) >= 8);
                Assert.Equal(HttpStatusCode.OK, (await c.GetAsync("/api/dashboard")).StatusCode);
            }
        );

    [SqlServerFact]
    public Task Concurrent_requests_cannot_double_allocate() =>
        WithDatabase(
            async (c, f) =>
            {
                var a = await Create(c);
                var b = await Create(c);
                var v = await Assign(c, a);
                await Assign(c, b);
                var container = await Available(c, v.OriginPortId);
                var results = await Task.WhenAll(
                    c.PostAsJsonAsync(
                        $"/api/shipments/{a}/containers",
                        new AllocateRequest(container.Id)
                    ),
                    c.PostAsJsonAsync(
                        $"/api/shipments/{b}/containers",
                        new AllocateRequest(container.Id)
                    )
                );
                Assert.Single(results, x => x.StatusCode == HttpStatusCode.NoContent);
                Assert.Single(results, x => x.StatusCode == HttpStatusCode.Conflict);
                using var scope = f.Services.CreateScope();
                Assert.Equal(
                    1,
                    await scope
                        .ServiceProvider.GetRequiredService<CargoFlowDbContext>()
                        .Allocations.CountAsync(x =>
                            x.ContainerId == container.Id && x.ReleasedAt == null
                        )
                );
            }
        );

    [SqlServerFact]
    public Task Invalid_input_route_and_transition_are_rejected() =>
        WithDatabase(
            async (c, _) =>
            {
                Assert.Equal(
                    HttpStatusCode.BadRequest,
                    (
                        await c.PostAsJsonAsync(
                            "/api/shipments",
                            new ShipmentRequest("", -1, 0, 0, 0, 0)
                        )
                    ).StatusCode
                );
                var id = await Create(c);
                Assert.Equal(
                    HttpStatusCode.Conflict,
                    (
                        await c.PostAsJsonAsync(
                            $"/api/shipments/{id}/status",
                            new TransitionRequest(ShipmentStatus.Delivered)
                        )
                    ).StatusCode
                );
                var wrong = (await c.GetFromJsonAsync<List<VoyageDto>>("/api/voyages"))!.First(x =>
                    x.Destination != "Rotterdam"
                );
                Assert.Equal(
                    HttpStatusCode.Conflict,
                    (
                        await c.PostAsJsonAsync(
                            $"/api/shipments/{id}/voyage",
                            new AssignVoyageRequest(wrong.Id)
                        )
                    ).StatusCode
                );
            }
        );

    [SqlServerFact]
    public Task Alert_rules_are_idempotent_while_unresolved() =>
        WithDatabase(
            async (c, _) =>
            {
                var id = await Create(c);
                await Assign(c, id);
                Assert.Equal(
                    HttpStatusCode.NoContent,
                    (await c.PostAsJsonAsync("/api/alerts/evaluate", new { })).StatusCode
                );
                await c.PostAsJsonAsync("/api/alerts/evaluate", new { });
                var alerts = await c.GetFromJsonAsync<Page<AlertDto>>("/api/alerts?pageSize=100");
                Assert.Single(alerts!.Items, a =>
                    a.ShipmentId == id && a.Title == "Container allocation required"
                );
            }
        );

    private record IdResponse(int Id);

    private record CustomerResponse(int Id);

    private record DetailResponse(ShipmentDto Shipment);
}
