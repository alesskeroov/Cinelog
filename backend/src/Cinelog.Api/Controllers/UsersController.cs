using Cinelog.Application.Common;
using Cinelog.Application.Features.Likes;
using Cinelog.Application.Features.Moderation;
using Cinelog.Application.Features.Lists;
using Cinelog.Application.Features.Users;
using Cinelog.Application.Features.Watchlist;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Cinelog.Api.Controllers;

[ApiController]
[Route("api/users/{userName}")]
public sealed class UsersController(UserService users, ModerationService moderation, ListService lists, WatchlistService watchlist, LikeService likes) : ControllerBase
{
    /// <summary>Ad və ya istifadəçi adı ilə axtarış (yalnız daxil olmuş istifadəçilər üçün).</summary>
    [HttpGet("~/api/users/search")]
    [Authorize]
    [ProducesResponseType<IReadOnlyList<UserSearchResultDto>>(StatusCodes.Status200OK)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    public Task<IReadOnlyList<UserSearchResultDto>> Search([FromQuery] string? q, CancellationToken ct) =>
        users.SearchAsync(q, ct);

    /// <summary>Profil (açıq). Daxil olmuş istifadəçi başqasına baxanda uyğunluq və izləmə vəziyyəti də gəlir.</summary>
    [HttpGet]
    [AllowAnonymous]
    [ProducesResponseType<ProfileDto>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public Task<ProfileDto> Get(string userName, CancellationToken ct) => users.GetProfileAsync(userName, ct);

    /// <summary>Daxil olmuş istifadəçi ilə bu istifadəçinin bütün ortaq filmləri (ikisinin də qiyməti ilə).</summary>
    [HttpGet("shared")]
    [Authorize]
    [ProducesResponseType<IReadOnlyList<SharedTitleDto>>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public Task<IReadOnlyList<SharedTitleDto>> Shared(string userName, CancellationToken ct) =>
        users.GetSharedTitlesAsync(userName, ct);

    /// <summary>"İzləyəcəyəm" siyahısı (açıq), son əlavə olunanlar yuxarıda, 30-luq səhifələr.</summary>
    [HttpGet("watchlist")]
    [AllowAnonymous]
    [ProducesResponseType<PagedResult<WatchlistEntryDto>>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public Task<PagedResult<WatchlistEntryDto>> Watchlist(string userName, [FromQuery] int page = 1, CancellationToken ct = default) =>
        watchlist.GetUserWatchlistAsync(userName, page, ct);

    /// <summary>Bəyənilən filmlər (açıq), son bəyənilənlər yuxarıda, 30-luq səhifələr.</summary>
    [HttpGet("likes/films")]
    [AllowAnonymous]
    [ProducesResponseType<PagedResult<LikedTitleDto>>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public Task<PagedResult<LikedTitleDto>> LikedFilms(string userName, [FromQuery] int page = 1, CancellationToken ct = default) =>
        likes.GetUserLikedTitlesAsync(userName, page, ct);

    /// <summary>İstifadəçinin siyahıları: sahibi hamısını, başqası yalnız açıqları görür. 30-luq səhifələr.</summary>
    [HttpGet("lists")]
    [AllowAnonymous]
    [ProducesResponseType<PagedResult<ListSummaryDto>>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public Task<PagedResult<ListSummaryDto>> Lists(string userName, [FromQuery] int page = 1, CancellationToken ct = default) =>
        lists.GetUserListsAsync(userName, page, ct);

    /// <summary>
    /// Qiymətləndirdiyi filmlər (hər başlıq üçün son qeyd), 30-luq səhifələrlə.
    /// sort: recent (standart) | oldest | ratingHigh | ratingLow | releaseNewest | releaseOldest | name.
    /// </summary>
    [HttpGet("ratings")]
    [AllowAnonymous]
    [ProducesResponseType<PagedResult<RatedTitleDto>>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public Task<PagedResult<RatedTitleDto>> Ratings(
        string userName, [FromQuery] int page = 1, [FromQuery] string? sort = null, CancellationToken ct = default) =>
        // Tanınmayan dəyər səhv vermir, standart sıralamaya düşür
        users.GetRatingsAsync(userName, page,
            Enum.TryParse<RatingsSort>(sort, ignoreCase: true, out var s) && Enum.IsDefined(s) ? s : RatingsSort.Recent, ct);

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

    /// <summary>İzləyicilər (30-luq səhifələrlə).</summary>
    [HttpGet("followers")]
    [AllowAnonymous]
    [ProducesResponseType<PagedResult<FollowUserDto>>(StatusCodes.Status200OK)]
    public Task<PagedResult<FollowUserDto>> Followers(string userName, [FromQuery] int page = 1, CancellationToken ct = default) =>
        users.GetFollowListAsync(userName, followers: true, page, ct);

    /// <summary>İzlədikləri.</summary>
    [HttpGet("following")]
    [AllowAnonymous]
    [ProducesResponseType<PagedResult<FollowUserDto>>(StatusCodes.Status200OK)]
    public Task<PagedResult<FollowUserDto>> Following(string userName, [FromQuery] int page = 1, CancellationToken ct = default) =>
        users.GetFollowListAsync(userName, followers: false, page, ct);

    /// <summary>Gündəlik: tarixli qeydlər, ən son izlənən yuxarıda, 50-lik səhifələr.</summary>
    [HttpGet("diary")]
    [AllowAnonymous]
    [ProducesResponseType<PagedResult<DiaryEntryDto>>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public Task<PagedResult<DiaryEntryDto>> Diary(string userName, [FromQuery] int page = 1, CancellationToken ct = default) =>
        users.GetDiaryAsync(userName, page, ct);

    /// <summary>Statistika: illər, onilliklər, janrlar, qiymət paylanması.</summary>
    [HttpGet("stats")]
    [AllowAnonymous]
    [ProducesResponseType<UserStatsDto>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public Task<UserStatsDto> Stats(string userName, CancellationToken ct) => users.GetStatsAsync(userName, ct);

    /// <summary>Linkdəki adın indiki forması (köhnə ad → yeni ad). Köhnə profil linklərini yönləndirmək üçün.</summary>
    [HttpGet("resolve")]
    [AllowAnonymous]
    [ProducesResponseType<UserNameDto>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public Task<UserNameDto> Resolve(string userName, CancellationToken ct) => users.ResolveUserNameAsync(userName, ct);

    /// <summary>İstifadəçinin rəyləri.</summary>
    [HttpGet("reviews")]
    [AllowAnonymous]
    [ProducesResponseType<PagedResult<UserReviewDto>>(StatusCodes.Status200OK)]
    public Task<PagedResult<UserReviewDto>> Reviews(string userName, [FromQuery] int page = 1, CancellationToken ct = default) =>
        users.GetUserReviewsAsync(userName, page, ct);

    /// <summary>Blokla: bir-birinizi heç yerdə görmürsünüz, izləmələr silinir.</summary>
    [HttpPost("block")]
    [Authorize]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> Block(string userName, CancellationToken ct)
    {
        await moderation.BlockAsync(userName, ct);
        return NoContent();
    }

    [HttpDelete("block")]
    [Authorize]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> Unblock(string userName, CancellationToken ct)
    {
        await moderation.UnblockAsync(userName, ct);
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
