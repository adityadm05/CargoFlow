using System.Text.Json.Serialization;
using CargoFlow.Api.Data;
using CargoFlow.Api.Middleware;
using CargoFlow.Api.Services;
using Microsoft.EntityFrameworkCore;
var builder = WebApplication.CreateBuilder(args);

// Add services to the container.

builder.Services.AddControllers().AddJsonOptions(o=>o.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter()));
builder.Services.AddDbContext<CargoFlowDbContext>(o=>o.UseSqlServer(builder.Configuration.GetConnectionString("CargoFlow")??throw new InvalidOperationException("Set ConnectionStrings__CargoFlow using environment configuration.")));
builder.Services.AddScoped<OperationsService>();builder.Services.AddScoped<QueryService>();
builder.Services.AddExceptionHandler<ExceptionHandler>();builder.Services.AddProblemDetails();
builder.Services.AddEndpointsApiExplorer();builder.Services.AddSwaggerGen();
builder.Services.AddCors(o=>o.AddDefaultPolicy(p=>{var origins=builder.Configuration.GetSection("Cors:Origins").Get<string[]>()??[];if(origins.Length>0)p.WithOrigins(origins).AllowAnyHeader().AllowAnyMethod();}));
// Learn more about configuring OpenAPI at https://aka.ms/aspnet/openapi

var app = builder.Build();

// Configure the HTTP request pipeline.
if (app.Environment.IsDevelopment())
{
    app.UseSwagger();app.UseSwaggerUI();
}

app.UseExceptionHandler();app.UseCors();
if(builder.Configuration.GetValue<bool>("Seed:Enabled")){await using var scope=app.Services.CreateAsyncScope();await SeedData.Initialize(scope.ServiceProvider.GetRequiredService<CargoFlowDbContext>());}
app.UseDefaultFiles();app.UseStaticFiles();

app.UseAuthorization();

app.MapControllers();
app.MapGet("/health",async(CargoFlowDbContext db,CancellationToken ct)=>await db.Database.CanConnectAsync(ct)?Results.Ok(new{status="healthy"}):Results.StatusCode(503));
app.MapFallbackToFile("index.html");

app.Run();
public partial class Program;
