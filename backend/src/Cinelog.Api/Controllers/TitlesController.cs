using Cinelog.Application.Abstractions;
using Cinelog.Application.Common;
using Cinelog.Application.Features.Titles;
using Cinelog.Domain.Enums;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace Cinelog.Api.Controllers;

[ApiController]
[Route("api/titles")]
[AllowAnonymous]   // axtarış və film səhifəsi daxil olmadan da görünür
[EnableRateLimiting(RateLimitPolicies.Titles)]
public sealed class TitlesController(TitleService titles) : ControllerBase
{
    /// <summary>TMDB-də film və serial axtarışı (nəticələr 10 dəqiqə cache-də saxlanır).</summary>
    [HttpGet("search")]
    [ProducesResponseType<IReadOnlyList<TitleSummaryDto>>(StatusCodes.Status200OK)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status503ServiceUnavailable)]
    public Task<IReadOnlyList<TitleSummaryDto>> Search([FromQuery] string? q, CancellationToken ct) =>
        titles.SearchAsync(new SearchTitlesRequest(q ?? string.Empty), ct);

    /// <summary>
    /// Onboarding üçün 20 başlıq: Cinelog-da ən çox qiymətləndirilənlər + sabit lövbər başlıqlar,
    /// çatmayan yer TMDB populyarlarından. Yeni istifadəçinin başqaları ilə ortaq reytinqi yaransın deyə.
    /// </summary>
    [HttpGet("onboarding")]
    [ProducesResponseType<IReadOnlyList<TitleSummaryDto>>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status503ServiceUnavailable)]
    public Task<IReadOnlyList<TitleSummaryDto>> Onboarding(CancellationToken ct) => titles.GetOnboardingAsync(ct);

    /// <summary>Populyar başlıqlar: 12 film + 8 serial, növbə ilə (TMDB, 6 saat cache).</summary>
    [HttpGet("popular")]
    [ProducesResponseType<IReadOnlyList<TitleSummaryDto>>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status503ServiceUnavailable)]
    public Task<IReadOnlyList<TitleSummaryDto>> Popular(CancellationToken ct) => titles.GetPopularAsync(ct);

    /// <summary>
    /// Kateqoriya üzrə gəzinti. type: movie | tv; sort: popular | rating | newest;
    /// year (məs. 2024) və ya decade (məs. 1990); minRating: TMDB ortalaması (0–10).
    /// </summary>
    [HttpGet("discover")]
    [ProducesResponseType<PagedResult<TitleSummaryDto>>(StatusCodes.Status200OK)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status503ServiceUnavailable)]
    public Task<PagedResult<TitleSummaryDto>> Discover(
        [FromQuery] string type = "movie", [FromQuery] int? genre = null, [FromQuery] int? year = null,
        [FromQuery] int? decade = null, [FromQuery] decimal? minRating = null, [FromQuery] string sort = "popular",
        [FromQuery] int page = 1, CancellationToken ct = default)
    {
        var mediaType = type == "tv" ? MediaType.TvShow : MediaType.Movie;
        // Tanınmayan sıralama → validator-un tutması üçün mövcud olmayan enum dəyəri
        var sortBy = Enum.TryParse<TmdbDiscoverSort>(sort, ignoreCase: true, out var parsed) && Enum.IsDefined(parsed)
            ? parsed : (TmdbDiscoverSort)(-1);
        return titles.DiscoverAsync(new DiscoverTitlesRequest(mediaType, genre, year, decade, minRating, sortBy, page), ct);
    }

    /// <summary>Hazırda kinoteatrlarda olan ən yeni filmlər (Lent üçün).</summary>
    [HttpGet("now-playing")]
    [ProducesResponseType<IReadOnlyList<TitleSummaryDto>>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status503ServiceUnavailable)]
    public Task<IReadOnlyList<TitleSummaryDto>> NowPlaying(CancellationToken ct) => titles.GetNowPlayingAsync(ct);

    /// <summary>Bazadakı başlıq.</summary>
    [HttpGet("{id:guid}")]
    [ProducesResponseType<TitleDto>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public Task<TitleDto> Get(Guid id, CancellationToken ct) => titles.GetByIdAsync(id, ct);

    /// <summary>Janr, rejissor, aktyorlar, müddət, ölkə, dil və IMDb reytinqi (24 saat cache).</summary>
    [HttpGet("{id:guid}/details")]
    [ProducesResponseType<TitleDetailsDto>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status503ServiceUnavailable)]
    public Task<TitleDetailsDto> Details(Guid id, CancellationToken ct) => titles.GetDetailsAsync(id, ct);

    /// <summary>Cinelog statistikası: orta qiymət, qiymət sayı, izləyənlər, paylanma.</summary>
    [HttpGet("{id:guid}/stats")]
    [ProducesResponseType<TitleStatsDto>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public Task<TitleStatsDto> Stats(Guid id, CancellationToken ct) => titles.GetStatsAsync(id, ct);

    /// <summary>Başlığın rəyləri (spoiler bayrağı ilə). sort: popular (standart) və ya recent.</summary>
    [HttpGet("{id:guid}/reviews")]
    [ProducesResponseType<PagedResult<ReviewDto>>(StatusCodes.Status200OK)]
    public Task<PagedResult<ReviewDto>> Reviews(Guid id, [FromQuery] int page = 1, [FromQuery] string? sort = null, CancellationToken ct = default) =>
        titles.GetReviewsAsync(id, page, popular: sort != "recent", ct);

    /// <summary>
    /// TMDB başlığını açır: bazada yoxdursa TMDB-dən gətirib yazır.
    /// Axtarış nəticəsindən film səhifəsinə keçid bu ünvanla olur (orada daxili Id hələ yoxdur).
    /// </summary>
    [HttpGet("tmdb/{mediaType:regex(^(movie|tv)$)}/{tmdbId:int:min(1)}")]
    [ProducesResponseType<TitleDto>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status503ServiceUnavailable)]
    public Task<TitleDto> GetByTmdbId(string mediaType, int tmdbId, CancellationToken ct) =>
        titles.GetOrImportAsync(mediaType == "movie" ? MediaType.Movie : MediaType.TvShow, tmdbId, ct);
}
