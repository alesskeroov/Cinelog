using Cinelog.Application.Common;
using Cinelog.Application.Features.Users;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Cinelog.Api.Controllers;

[ApiController]
[Route("api/users/{userName}")]
public sealed class UsersController(UserService users) : ControllerBase
{
    /// <summary>Profil (açıq). Daxil olmuş istifadəçi başqasına baxanda uyğunluq və izləmə vəziyyəti də gəlir.</summary>
    [HttpGet]
    [AllowAnonymous]
    [ProducesResponseType<ProfileDto>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public Task<ProfileDto> Get(string userName, CancellationToken ct) => users.GetProfileAsync(userName, ct);

    /// <summary>Qiymətləndirdiyi filmlər (hər başlıq üçün son qeyd), 30-luq səhifələrlə.</summary>
    [HttpGet("ratings")]
    [AllowAnonymous]
    [ProducesResponseType<PagedResult<RatedTitleDto>>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public Task<PagedResult<RatedTitleDto>> Ratings(string userName, [FromQuery] int page = 1, CancellationToken ct = default) =>
        users.GetRatingsAsync(userName, page, ct);

    /// <summary>İzlə (təkrar sorğu xəta vermir).</summary>
    [HttpPost("follow")]
    [Authorize]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Follow(string userName, CancellationToken ct)
    {
        await users.FollowAsync(userName, ct);
        return NoContent();
    }

    /// <summary>İzləməni dayandır.</summary>
    [HttpDelete("follow")]
    [Authorize]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Unfollow(string userName, CancellationToken ct)
    {
        await users.UnfollowAsync(userName, ct);
        return NoContent();
    }
}
