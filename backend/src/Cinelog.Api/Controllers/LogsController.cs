using Cinelog.Application.Features.Logs;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Cinelog.Api.Controllers;

[ApiController]
[Route("api/logs")]
[Authorize]
public sealed class LogsController(LogService logs) : ControllerBase
{
    /// <summary>Öz qeydlərin (yenidən köhnəyə, ən çox 100). titleId ilə bir başlıq üzrə süzmək olar.</summary>
    [HttpGet("me")]
    [ProducesResponseType<IReadOnlyList<MyLogDto>>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public Task<IReadOnlyList<MyLogDto>> Mine([FromQuery] Guid? titleId, CancellationToken ct) => logs.GetMineAsync(titleId, ct);

    /// <summary>Filmi/serialı qeyd et ("izlədim"). Tarix və reytinq ixtiyaridir.</summary>
    [HttpPost]
    [ProducesResponseType<LogDto>(StatusCodes.Status201Created)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Create(CreateLogRequest request, CancellationToken ct)
    {
        var log = await logs.CreateAsync(request, ct);
        return StatusCode(StatusCodes.Status201Created, log);
    }

    /// <summary>Öz qeydini dəyiş.</summary>
    [HttpPut("{id:guid}")]
    [ProducesResponseType<LogDto>(StatusCodes.Status200OK)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public Task<LogDto> Update(Guid id, UpdateLogRequest request, CancellationToken ct) => logs.UpdateAsync(id, request, ct);

    /// <summary>Öz qeydini sil.</summary>
    [HttpDelete("{id:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Delete(Guid id, CancellationToken ct)
    {
        await logs.DeleteAsync(id, ct);
        return NoContent();
    }
}
