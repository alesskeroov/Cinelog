using Cinelog.Application.Common;
using Cinelog.Application.Features.Feed;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Cinelog.Api.Controllers;

[ApiController]
[Route("api/feed")]
[Authorize]
public sealed class FeedController(FeedService feed) : ControllerBase
{
    /// <summary>İzlədiyin insanların son qeydləri (20-lik səhifələrlə).</summary>
    [HttpGet]
    [ProducesResponseType<PagedResult<FeedItemDto>>(StatusCodes.Status200OK)]
    public Task<PagedResult<FeedItemDto>> Get([FromQuery] int page = 1, CancellationToken ct = default) => feed.GetAsync(page, ct);

    /// <summary>Profilin "Fəaliyyət" tabı: istifadəçinin və izlədiklərinin son qeydləri (açıq, 20-lik səhifələr).</summary>
    [HttpGet("~/api/users/{userName}/activity")]
    [AllowAnonymous]
    [ProducesResponseType<PagedResult<FeedItemDto>>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public Task<PagedResult<FeedItemDto>> UserActivity(string userName, [FromQuery] int page = 1, CancellationToken ct = default) =>
        feed.GetUserActivityAsync(userName, page, ct);
}
