using Cinelog.Application.Features.Moderation;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Cinelog.Api.Controllers;

[ApiController]
[Route("api/reports")]
[Authorize]
public sealed class ReportsController(ModerationService moderation) : ControllerBase
{
    /// <summary>Şikayət (MVP: yalnız saxlanılır).</summary>
    [HttpPost]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Create(CreateReportRequest request, CancellationToken ct)
    {
        await moderation.ReportAsync(request, ct);
        return NoContent();
    }
}
