using CargoFlow.Api.Services;
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;

namespace CargoFlow.Api.Middleware;

public class ExceptionHandler(ILogger<ExceptionHandler> logger) : IExceptionHandler
{
    public async ValueTask<bool> TryHandleAsync(HttpContext ctx, Exception ex, CancellationToken ct)
    {
        var status = ex switch
        {
            OperationalException o => o.Status,
            DbUpdateConcurrencyException => 409,
            DbUpdateException { InnerException: SqlException { Number: 2601 or 2627 or 547 } } =>
                409,
            SqlException { Number: 1205 } => 409,
            _ => 500,
        };
        // EF may wrap SQL deadlocks in DbUpdateException or InvalidOperationException.
        for (Exception? cause = ex; cause != null; cause = cause.InnerException)
            if (cause is SqlException { Number: 1205 or 2601 or 2627 or 3960 })
                status = StatusCodes.Status409Conflict;
        logger.Log(
            status == 500 ? LogLevel.Error : LogLevel.Warning,
            ex,
            "Request failed: {Method} {Path} ({Status})",
            ctx.Request.Method,
            ctx.Request.Path,
            status
        );
        ctx.Response.StatusCode = status;
        await ctx.Response.WriteAsJsonAsync(
            new ProblemDetails
            {
                Status = status,
                Title =
                    status == 500 ? "The operation could not be completed." : "Operation rejected",
                Detail =
                    ex is OperationalException ? ex.Message
                    : status == 409
                        ? "The record changed or conflicts with an existing record. Refresh and try again."
                    : "Please try again. Contact support with the trace ID if this continues.",
                Extensions = { { "traceId", ctx.TraceIdentifier } },
            },
            ct
        );
        return true;
    }
}
