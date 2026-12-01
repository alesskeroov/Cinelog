using Cinelog.Domain.Entities;

namespace Cinelog.Application.Features.Auth;

public sealed record RegisterRequest(string UserName, string Email, string Password);

/// <summary>Login: email və ya istifadəçi adı.</summary>
public sealed record LoginRequest(string Login, string Password);

public sealed record UserDto(Guid Id, string UserName, string DisplayName, string Email, string? AvatarUrl, string Role)
{
    public static UserDto From(User user) =>
        new(user.Id, user.UserName, user.DisplayName, user.Email, user.AvatarUrl, user.Role.ToString());
}

/// <summary>
/// Servisin daxili nəticəsi. RefreshToken JSON-da qaytarılmır —
/// Api qatı onu httpOnly cookie-yə yazır (JavaScript oxuya bilmir → XSS-dən qorunur).
/// </summary>
public sealed record AuthResult(
    string AccessToken,
    DateTime AccessTokenExpiresAt,
    string RefreshToken,
    DateTime RefreshTokenExpiresAt,
    UserDto User);
