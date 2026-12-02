using Cinelog.Application.Common;
using Cinelog.Application.Features.Notifications;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Cinelog.Api.Controllers;

[ApiController]
[Route("api/notifications")]
[Authorize]
public sealed class NotificationsController(NotificationService notifications) : ControllerBase
{
    /// <summary>Mənim bildirişlərim, yenilər yuxarıda, 30-luq səhifələrlə. Oxunmamış say: /api/me/counts.</summary>
    [HttpGet]
    [ProducesResponseType<PagedResult<NotificationDto>>(StatusCodes.Status200OK)]
    public Task<PagedResult<NotificationDto>> List([FromQuery] int page = 1, CancellationToken ct = default) =>
        notifications.ListAsync(page, ct);

    /// <summary>Hamısını oxunmuş et (bildiriş səhifəsi açılanda).</summary>
    [HttpPost("read-all")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> ReadAll(CancellationToken ct)
    {
        await notifications.MarkAllReadAsync(ct);
        return NoContent();
    }
}
