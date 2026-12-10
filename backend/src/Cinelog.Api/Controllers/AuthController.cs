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

    /// <summary>
    /// Yeni hesab yaradır və emailə təsdiq linki göndərir (202). Təsdiq tələb olunmursa (Auth:RequireConfirmedEmail=false)
    /// dərhal daxil edir (201 + AuthResponse).
    /// </summary>
    [HttpPost("register")]
    [EnableRateLimiting(RateLimitPolicies.Auth)]
    [ProducesResponseType<AuthResponse>(StatusCodes.Status201Created)]
    [ProducesResponseType<RegisterPendingResponse>(StatusCodes.Status202Accepted)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Register(RegisterRequest request, CancellationToken ct)
    {
        var result = await auth.RegisterAsync(request, ct);
        if (result.Session is null)
            return StatusCode(StatusCodes.Status202Accepted, new RegisterPendingResponse(result.Email));
        SetRefreshCookie(result.Session);
        return StatusCode(StatusCodes.Status201Created, AuthResponse.From(result.Session));
    }

    /// <summary>Emaildəki linkin tokeni: email təsdiqlənir və istifadəçi daxil olur.</summary>
    [HttpPost("confirm-email")]
    [EnableRateLimiting(RateLimitPolicies.Auth)]
    [ProducesResponseType<AuthResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    public async Task<ActionResult<AuthResponse>> ConfirmEmail(TokenRequest request, CancellationToken ct)
    {
        var result = await auth.ConfirmEmailAsync(request, ct);
        SetRefreshCookie(result);
        return AuthResponse.From(result);
    }

    /// <summary>Təsdiq linkini yenidən göndərir. Cavab həmişə 204 (email olub-olmamasını açıqlamır).</summary>
    [HttpPost("resend-confirmation")]
    [EnableRateLimiting(RateLimitPolicies.Auth)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> ResendConfirmation(EmailRequest request, CancellationToken ct)
    {
        await auth.ResendConfirmationAsync(request, ct);
        return NoContent();
    }

    /// <summary>Emaili dəyiş: yeni ünvana təsdiq linki gedir. Parolu olan hesabda hazırkı parol lazımdır.</summary>
    [HttpPost("email-change")]
    [Authorize]
    [EnableRateLimiting(RateLimitPolicies.Auth)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> RequestEmailChange(ChangeEmailRequest request, CancellationToken ct)
    {
        await auth.RequestEmailChangeAsync(request, ct);
        return NoContent();
    }

    /// <summary>Gözləyən email dəyişikliyini ləğv et.</summary>
    [HttpDelete("email-change")]
    [Authorize]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> CancelEmailChange(CancellationToken ct)
    {
        await auth.CancelEmailChangeAsync(ct);
        return NoContent();
    }

    /// <summary>Yeni emaildəki linkin tokeni: email dəyişir (girişsiz də işləyir).</summary>
    [HttpPost("confirm-email-change")]
    [EnableRateLimiting(RateLimitPolicies.Auth)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> ConfirmEmailChange(TokenRequest request, CancellationToken ct)
    {
        await auth.ConfirmEmailChangeAsync(request, ct);
        return NoContent();
    }

    /// <summary>"Şifrəni unutdum": emailə bərpa linki. Cavab həmişə 204.</summary>
    [HttpPost("forgot-password")]
    [EnableRateLimiting(RateLimitPolicies.Auth)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> ForgotPassword(EmailRequest request, CancellationToken ct)
    {
        await auth.ForgotPasswordAsync(request, ct);
        return NoContent();
    }

    /// <summary>Bərpa linkinin tokeni + yeni parol. Bütün sessiyalar bağlanır; sonra parolla daxil olmaq lazımdır.</summary>
    [HttpPost("reset-password")]
    [EnableRateLimiting(RateLimitPolicies.Auth)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> ResetPassword(ResetPasswordRequest request, CancellationToken ct)
    {
        await auth.ResetPasswordAsync(request, ct);
        return NoContent();
    }

    /// <summary>Google ID tokeni ilə giriş/qeydiyyat. IsNewUser=true → frontend onboarding-ə aparır.</summary>
    [HttpPost("google")]
    [EnableRateLimiting(RateLimitPolicies.Auth)]
    [ProducesResponseType<AuthResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status401Unauthorized)]
    public async Task<ActionResult<AuthResponse>> Google(GoogleLoginRequest request, CancellationToken ct)
    {
        var result = await auth.GoogleLoginAsync(request, ct);
        SetRefreshCookie(result);
        return AuthResponse.From(result);
    }

    /// <summary>Email/istifadəçi adı + parol ilə giriş.</summary>
    [HttpPost("login")]
    [EnableRateLimiting(RateLimitPolicies.Auth)]
    [ProducesResponseType<AuthResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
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
        // "Məni xatırla" seçilməyibsə Expires yoxdur → sessiya cookie-si, brauzer bağlananda silinir
        Response.Cookies.Append(RefreshCookieName, result.RefreshToken,
            CookieOptions(result.IsPersistent ? result.RefreshTokenExpiresAt : null));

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
public sealed record AuthResponse(string AccessToken, DateTime AccessTokenExpiresAt, UserDto User, bool IsNewUser = false)
{
    public static AuthResponse From(AuthResult r) => new(r.AccessToken, r.AccessTokenExpiresAt, r.User, r.IsNewUser);
}

/// <summary>Qeydiyyat qəbul olundu, amma email təsdiqlənməlidir.</summary>
public sealed record RegisterPendingResponse(string Email)
{
    public bool RequiresEmailConfirmation => true;
}
