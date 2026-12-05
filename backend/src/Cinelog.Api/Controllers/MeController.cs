using Cinelog.Application.Features.Conversations;
using Cinelog.Application.Features.Moderation;
using Cinelog.Application.Features.Lists;
using Cinelog.Application.Features.Tonight;
using Cinelog.Application.Features.Users;
using Cinelog.Application.Features.Watchlist;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Cinelog.Api.Controllers;

[ApiController]
[Route("api/me")]
[Authorize]
public sealed class MeController(UserService users, ConversationService conversations, ModerationService moderation, ListService lists, WatchlistService watchlist, TonightService tonight) : ControllerBase
{
    /// <summary>Bu film mənim "İzləyəcəyəm" siyahımdadırmı.</summary>
    [HttpGet("watchlist/{titleId:guid}")]
    [ProducesResponseType<WatchlistStatusDto>(StatusCodes.Status200OK)]
    public Task<WatchlistStatusDto> WatchlistStatus(Guid titleId, CancellationToken ct) => watchlist.GetStatusAsync(titleId, ct);

    /// <summary>"İzləyəcəyəm"ə əlavə et (təkrar çağırış xəta vermir).</summary>
    [HttpPut("watchlist/{titleId:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> AddToWatchlist(Guid titleId, CancellationToken ct)
    {
        await watchlist.AddAsync(titleId, ct);
        return NoContent();
    }

    /// <summary>"İzləyəcəyəm"dən çıxar (yoxdursa da 204).</summary>
    [HttpDelete("watchlist/{titleId:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> RemoveFromWatchlist(Guid titleId, CancellationToken ct)
    {
        await watchlist.RemoveAsync(titleId, ct);
        return NoContent();
    }

    /// <summary>Öz siyahılarım. titleId verilibsə, hər birində o filmin olub-olmadığı ("Siyahıya əlavə et" dialoqu).</summary>
    [HttpGet("lists")]
    [ProducesResponseType<IReadOnlyList<MyListOptionDto>>(StatusCodes.Status200OK)]
    public Task<IReadOnlyList<MyListOptionDto>> MyLists([FromQuery] Guid? titleId, CancellationToken ct) =>
        lists.GetMineAsync(titleId, ct);

    /// <summary>"Ən sevdiyim 4 film" — siyahını tam əvəz edir, sıra saxlanılır.</summary>
    [HttpPut("favorites")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> SetFavorites(SetFavoritesRequest request, CancellationToken ct)
    {
        await users.SetFavoritesAsync(request, ct);
        return NoContent();
    }

    /// <summary>Profili redaktə et: ad, bio, link.</summary>
    [HttpPut("profile")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> UpdateProfile(UpdateProfileRequest request, CancellationToken ct)
    {
        await users.UpdateProfileAsync(request, ct);
        return NoContent();
    }

    /// <summary>Parolu dəyiş.</summary>
    [HttpPut("password")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> ChangePassword(ChangePasswordRequest request, CancellationToken ct)
    {
        await users.ChangePasswordAsync(request, ct);
        return NoContent();
    }

    /// <summary>Profil şəkli yüklə (JPG/PNG/WebP, ≤ 1 MB). Brauzer onu əvvəlcədən kvadrat kəsib kiçildir.</summary>
    [HttpPost("avatar")]
    [RequestSizeLimit(2 * 1024 * 1024)]
    [ProducesResponseType<AvatarDto>(StatusCodes.Status200OK)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    public async Task<AvatarDto> UploadAvatar(IFormFile file, CancellationToken ct)
    {
        await using var stream = file.OpenReadStream();
        return await users.SetAvatarAsync(stream, file.Length, ct);
    }

    [HttpDelete("avatar")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> RemoveAvatar(CancellationToken ct)
    {
        await users.RemoveAvatarAsync(ct);
        return NoContent();
    }

    /// <summary>Bloklananlar.</summary>
    [HttpGet("blocks")]
    public Task<IReadOnlyList<BlockedUserDto>> Blocks(CancellationToken ct) => moderation.ListBlocksAsync(ct);

    /// <summary>Menyu sayğacları: mənə gələn sorğular və oxunmamış mesajlar.</summary>
    [HttpGet("counts")]
    public Task<CountsDto> Counts(CancellationToken ct) => conversations.GetCountsAsync(ct);

    /// <summary>Ayarlar: "Kəşfdə görün".</summary>
    [HttpPatch("settings")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> UpdateSettings(UpdateSettingsRequest request, CancellationToken ct)
    {
        await users.UpdateSettingsAsync(request, ct);
        return NoContent();
    }

    /// <summary>Profil görünüşü: banner filmi və profil rəngi.</summary>
    [HttpPut("appearance")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> UpdateAppearance(UpdateAppearanceRequest request, CancellationToken ct)
    {
        await users.UpdateAppearanceAsync(request, ct);
        return NoContent();
    }

    /// <summary>"Bu gün nə izləyim?" çarxının namizədləri: watchlist → uyğun insanların sevdikləri → populyar.</summary>
    [HttpGet("tonight")]
    [ProducesResponseType<TonightDto>(StatusCodes.Status200OK)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    public Task<TonightDto> Tonight(
        [FromQuery] string type = "all", [FromQuery] int? genre = null, [FromQuery] int? decade = null,
        [FromQuery] string? ratingSource = null, [FromQuery] decimal? minRating = null,
        [FromQuery] string[]? exclude = null,
        CancellationToken ct = default)
    {
        // Tanınmayan növ/mənbə → validator-un tutması üçün mövcud olmayan enum dəyəri
        var parsed = Enum.TryParse<TonightType>(type, ignoreCase: true, out var t) && Enum.IsDefined(t) ? t : (TonightType)(-1);
        TonightRatingSource? source = ratingSource is null ? null
            : Enum.TryParse<TonightRatingSource>(ratingSource, ignoreCase: true, out var s) && Enum.IsDefined(s) ? s : (TonightRatingSource)(-1);
        return tonight.GetAsync(new TonightRequest(parsed, genre, decade, source, minRating, exclude), ct);
    }
}
