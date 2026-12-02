using Cinelog.Application.Features.Conversations;
using Cinelog.Application.Features.Users;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Cinelog.Api.Controllers;

[ApiController]
[Route("api/me")]
[Authorize]
public sealed class MeController(UserService users, ConversationService conversations) : ControllerBase
{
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
}
