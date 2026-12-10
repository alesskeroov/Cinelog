using Cinelog.Domain.Entities;

namespace Cinelog.Application.Features.Auth;

public sealed record RegisterRequest(string UserName, string Email, string Password);

/// <summary>Login: email və ya istifadəçi adı. RememberMe=false → brauzer bağlananda sessiya bitir.</summary>
public sealed record LoginRequest(string Login, string Password, bool RememberMe = true);

public sealed record EmailRequest(string Email);

public sealed record TokenRequest(string Token);

/// <summary>Email dəyişmə sorğusu. Parolu olan hesabda hazırkı parol tələb olunur (Google-only hesabda boş).</summary>
public sealed record ChangeEmailRequest(string NewEmail, string? CurrentPassword);

public sealed record ResetPasswordRequest(string Token, string Password);

public sealed record GoogleLoginRequest(string IdToken, bool RememberMe = true);

public sealed record UserDto(Guid Id, string UserName, string DisplayName, string Email, string? AvatarUrl, string Role)
{
    public static UserDto From(User user) =>
        new(user.Id, user.UserName, user.DisplayName, user.Email, user.AvatarUrl, user.Role.ToString());
}

/// <summary>
/// Servisin daxili nəticəsi. RefreshToken JSON-da qaytarılmır —
/// Api qatı onu httpOnly cookie-yə yazır (JavaScript oxuya bilmir → XSS-dən qorunur).
/// IsPersistent=false → cookie Expires-siz yazılır (brauzer bağlananda silinir).
/// </summary>
public sealed record AuthResult(
    string AccessToken,
    DateTime AccessTokenExpiresAt,
    string RefreshToken,
    DateTime RefreshTokenExpiresAt,
    bool IsPersistent,
    UserDto User,
    bool IsNewUser = false);

/// <summary>Qeydiyyatın nəticəsi: ya dərhal sessiya (Session), ya da "emailini təsdiqlə" (Session = null).</summary>
public sealed record RegisterResult(AuthResult? Session, string Email);
