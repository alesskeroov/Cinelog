using Cinelog.Application.Common;
using Cinelog.Application.Features.Comments;
using Cinelog.Application.Features.Reviews;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace Cinelog.Api.Controllers;

[ApiController]
[Route("api/reviews")]
public sealed class ReviewsController(ReviewService reviews, CommentService comments, TimeProvider time) : ControllerBase
{
    /// <summary>Populyar rəylər (açıq), 20-lik səhifələr. period: week, month, year, all (standart: month).</summary>
    [HttpGet]
    [AllowAnonymous]
    [ProducesResponseType<PagedResult<PopularReviewDto>>(StatusCodes.Status200OK)]
    public Task<PagedResult<PopularReviewDto>> Popular([FromQuery] int page = 1, [FromQuery] string? period = null, CancellationToken ct = default)
    {
        int? days = period switch { "week" => 7, "year" => 365, "all" => null, _ => 30 };
        return reviews.GetPopularAsync(page, days, time.GetUtcNow().UtcDateTime, ct);
    }

    /// <summary>Tək rəy (açıq). id = qeydin id-si.</summary>
    [HttpGet("{logId:guid}")]
    [AllowAnonymous]
    [ProducesResponseType<ReviewDetailsDto>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public Task<ReviewDetailsDto> Get(Guid logId, CancellationToken ct) => reviews.GetAsync(logId, ct);
    /// <summary>Şərhlər, köhnədən yeniyə, 50-lik səhifələr (açıq).</summary>
    [HttpGet("{logId:guid}/comments")]
    [AllowAnonymous]
    [ProducesResponseType<PagedResult<CommentDto>>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public Task<PagedResult<CommentDto>> Comments(Guid logId, [FromQuery] int page = 1, CancellationToken ct = default) =>
        comments.GetReviewCommentsAsync(logId, page, ct);

    /// <summary>Şərh yaz (1–1000 simvol). Dəqiqədə 30-dan çox olmaz.</summary>
    [HttpPost("{logId:guid}/comments")]
    [Authorize]
    [EnableRateLimiting(RateLimitPolicies.Messages)]
    [ProducesResponseType<CommentDto>(StatusCodes.Status201Created)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> AddComment(Guid logId, CreateCommentRequest request, CancellationToken ct)
    {
        var comment = await comments.AddReviewCommentAsync(logId, request, ct);
        return StatusCode(StatusCodes.Status201Created, comment);
    }

    /// <summary>Şərhi sil: müəllifi və ya rəyin sahibi.</summary>
    [HttpDelete("{logId:guid}/comments/{commentId:guid}")]
    [Authorize]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> DeleteComment(Guid logId, Guid commentId, CancellationToken ct)
    {
        await comments.DeleteReviewCommentAsync(logId, commentId, ct);
        return NoContent();
    }
}
