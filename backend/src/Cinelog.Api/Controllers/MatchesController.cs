using Cinelog.Application.Common;
using Cinelog.Application.Features.Matching;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Cinelog.Api.Controllers;

[ApiController]
[Route("api/matches")]
[Authorize]
public sealed class MatchesController(MatchService matches) : ControllerBase
{
    /// <summary>"Səninlə uyğun gələnlər": faizə görə azalan, 20-lik səhifələrlə.</summary>
    [HttpGet]
    [ProducesResponseType<PagedResult<MatchDto>>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public Task<PagedResult<MatchDto>> Get([FromQuery] int page = 1, CancellationToken ct = default) =>
        matches.GetMatchesAsync(page, ct);
}
