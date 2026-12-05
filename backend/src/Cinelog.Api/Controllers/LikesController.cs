using Cinelog.Application.Features.Likes;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Cinelog.Api.Controllers;

/// <summary>Mənim bəyənmələrim: film, rəy, siyahı. PUT = bəyən, DELETE = geri al (hər ikisi idempotent).</summary>
[ApiController]
[Route("api/me/likes")]
[Authorize]
public sealed class LikesController(LikeService likes) : ControllerBase
{
    /// <summary>Bu filmi bəyənmişəmmi.</summary>
    [HttpGet("titles/{titleId:guid}")]
    [ProducesResponseType<LikeStatusDto>(StatusCodes.Status200OK)]
    public Task<LikeStatusDto> TitleStatus(Guid titleId, CancellationToken ct) => likes.GetTitleStatusAsync(titleId, ct);

    [HttpPut("titles/{titleId:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> LikeTitle(Guid titleId, CancellationToken ct)
    {
        await likes.LikeTitleAsync(titleId, ct);
        return NoContent();
    }

    [HttpDelete("titles/{titleId:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> UnlikeTitle(Guid titleId, CancellationToken ct)
    {
        await likes.UnlikeTitleAsync(titleId, ct);
        return NoContent();
    }

    /// <summary>Rəyi bəyən (rəy = mətni olan qeyd; id qeydin id-sidir).</summary>
    [HttpPut("reviews/{logId:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> LikeReview(Guid logId, CancellationToken ct)
    {
        await likes.LikeReviewAsync(logId, ct);
        return NoContent();
    }

    [HttpDelete("reviews/{logId:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> UnlikeReview(Guid logId, CancellationToken ct)
    {
        await likes.UnlikeReviewAsync(logId, ct);
        return NoContent();
    }

    [HttpPut("lists/{listId:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> LikeList(Guid listId, CancellationToken ct)
    {
        await likes.LikeListAsync(listId, ct);
        return NoContent();
    }

    [HttpDelete("lists/{listId:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> UnlikeList(Guid listId, CancellationToken ct)
    {
        await likes.UnlikeListAsync(listId, ct);
        return NoContent();
    }
}
