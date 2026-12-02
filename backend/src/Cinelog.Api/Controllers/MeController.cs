using Cinelog.Application.Features.Conversations;
using Cinelog.Application.Features.Moderation;
using Cinelog.Application.Features.Lists;
using Cinelog.Application.Features.Users;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Cinelog.Api.Controllers;

[ApiController]
[Route("api/me")]
[Authorize]
public sealed class MeController(UserService users, ConversationService conversations, ModerationService moderation, ListService lists) : ControllerBase
{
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
}
