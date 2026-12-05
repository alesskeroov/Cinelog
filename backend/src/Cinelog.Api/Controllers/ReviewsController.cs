using Cinelog.Application.Features.Reviews;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Cinelog.Api.Controllers;

[ApiController]
[Route("api/reviews")]
public sealed class ReviewsController(ReviewService reviews) : ControllerBase
{
    /// <summary>Tək rəy (açıq). id = qeydin id-si.</summary>
    [HttpGet("{logId:guid}")]
    [AllowAnonymous]
    [ProducesResponseType<ReviewDetailsDto>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public Task<ReviewDetailsDto> Get(Guid logId, CancellationToken ct) => reviews.GetAsync(logId, ct);
}
