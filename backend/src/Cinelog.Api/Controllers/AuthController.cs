using Cinelog.Application.Features.Auth;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace Cinelog.Api.Controllers;

[ApiController]
[Route("api/auth")]
public sealed class AuthController(AuthService auth, IWebHostEnvironment env) : ControllerBase
{
    public const string RefreshCookieName = "cinelog_refresh";

    /// <summary>Yeni hesab yaradır və dərhal daxil edir.</summary>
    [HttpPost("register")]
    [EnableRateLimiting(RateLimitPolicies.Auth)]
    [ProducesResponseType<AuthResponse>(StatusCodes.Status201Created)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Register(RegisterRequest request, CancellationToken ct)
    {
        var result = await auth.RegisterAsync(request, ct);
        SetRefreshCookie(result);
        return StatusCode(StatusCodes.Status201Created, AuthResponse.From(result));
    }

    /// <summary>Email/istifadəçi adı + parol ilə giriş.</summary>
    [HttpPost("login")]
    [EnableRateLimiting(RateLimitPolicies.Auth)]
    [ProducesResponseType<AuthResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status401Unauthorized)]
    public async Task<ActionResult<AuthResponse>> Login(LoginRequest request, CancellationToken ct)
    {
        var result = await auth.LoginAsync(request, ct);
        SetRefreshCookie(result);
        return AuthResponse.From(result);
    }

    /// <summary>Cookie-dəki refresh token ilə yeni access token alır (rotasiya).</summary>
    [HttpPost("refresh")]
    [EnableRateLimiting(RateLimitPolicies.Auth)]
    [ProducesResponseType<AuthResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status401Unauthorized)]
    public async Task<ActionResult<AuthResponse>> Refresh(CancellationToken ct)
    {
        try
        {
            var result = await auth.RefreshAsync(Request.Cookies[RefreshCookieName], ct);
            SetRefreshCookie(result);
            return AuthResponse.From(result);
        }
        catch
        {
            DeleteRefreshCookie();   // etibarsız cookie brauzerdə qalmasın
            throw;
        }
    }

    /// <summary>Sessiyanı bağlayır: refresh token ləğv olunur, cookie silinir.</summary>
    [HttpPost("logout")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> Logout(CancellationToken ct)
    {
        await auth.LogoutAsync(Request.Cookies[RefreshCookieName], ct);
        DeleteRefreshCookie();
        return NoContent();
    }

    /// <summary>Daxil olmuş istifadəçinin məlumatları.</summary>
    [Authorize]
    [HttpGet("me")]
    [ProducesResponseType<UserDto>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public Task<UserDto> Me(CancellationToken ct) => auth.GetCurrentUserAsync(ct);

    private void SetRefreshCookie(AuthResult result) =>
        Response.Cookies.Append(RefreshCookieName, result.RefreshToken, CookieOptions(result.RefreshTokenExpiresAt));

    private void DeleteRefreshCookie() =>
        Response.Cookies.Delete(RefreshCookieName, CookieOptions(expires: null));

    private CookieOptions CookieOptions(DateTime? expires) => new()
    {
        HttpOnly = true,                         // JavaScript oxuya bilmir (XSS-dən qoruma)
        Secure = !env.IsDevelopment(),           // production-da yalnız HTTPS
        SameSite = SameSiteMode.Lax,             // başqa saytlardan POST ilə göndərilmir (CSRF-dən qoruma)
        Path = "/api/auth",                      // cookie yalnız auth endpoint-lərinə gedir
        Expires = expires
    };
}

/// <summary>Klientə qaytarılan cavab. Refresh token burada YOXDUR — o, httpOnly cookie-dədir.</summary>
public sealed record AuthResponse(string AccessToken, DateTime AccessTokenExpiresAt, UserDto User)
{
    public static AuthResponse From(AuthResult r) => new(r.AccessToken, r.AccessTokenExpiresAt, r.User);
}
