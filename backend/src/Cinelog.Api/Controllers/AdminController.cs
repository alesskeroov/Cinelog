using Cinelog.Application.Features.Admin;
using Cinelog.Domain.Enums;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Cinelog.Api.Controllers;

/// <summary>Admin panel. Qoruma buradadır: rolu Admin olmayan 403 alır.</summary>
[ApiController]
[Route("api/admin")]
[Authorize(Roles = "Admin")]
public sealed class AdminController(AdminService admin) : ControllerBase
{
    /// <summary>Şikayətlər (20-lik səhifə, yenidən köhnəyə). status: open | closed.</summary>
    [HttpGet("reports")]
    public Task<AdminReportListDto> Reports([FromQuery] ReportStatus status = ReportStatus.Open, [FromQuery] int page = 1, CancellationToken ct = default) =>
        admin.ListReportsAsync(status, page, ct);

    [HttpGet("reports/{id:guid}")]
    [ProducesResponseType<AdminReportDetailDto>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public Task<AdminReportDetailDto> Report(Guid id, CancellationToken ct) => admin.GetReportAsync(id, ct);

    [HttpPost("reports/{id:guid}/close")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> CloseReport(Guid id, CloseReportRequest request, CancellationToken ct)
    {
        await admin.CloseReportAsync(id, request.Note, ct);
        return NoContent();
    }

    /// <summary>İstifadəçi axtarışı (ad, görünən ad, e-poçt), ən çox 20. Boş q: ən yeni istifadəçilər.</summary>
    [HttpGet("users")]
    public Task<IReadOnlyList<AdminUserRowDto>> Users([FromQuery] string? q, CancellationToken ct) => admin.SearchUsersAsync(q, ct);

    [HttpGet("users/{userName}")]
    [ProducesResponseType<AdminUserDetailDto>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public Task<AdminUserDetailDto> UserDetail(string userName, CancellationToken ct) => admin.GetUserAsync(userName, ct);

    [HttpPost("users/{userName}/ban")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Ban(string userName, BanRequest request, CancellationToken ct)
    {
        await admin.BanAsync(userName, request, ct);
        return NoContent();
    }

    [HttpPost("users/{userName}/unban")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Unban(string userName, CancellationToken ct)
    {
        await admin.UnbanAsync(userName, ct);
        return NoContent();
    }
}
