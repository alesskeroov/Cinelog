using Cinelog.Domain.Entities;

namespace Cinelog.Application.Abstractions;

public interface ITokenService
{
    /// <summary>Qısaömürlü JWT access token yaradır.</summary>
    AccessToken CreateAccessToken(User user);

    /// <summary>Təsadüfi refresh token yaradır (açıq mətn — yalnız klientə verilir).</summary>
    string GenerateRefreshToken();

    /// <summary>Refresh tokenin bazada saxlanan SHA-256 hash-i.</summary>
    string HashRefreshToken(string refreshToken);

    TimeSpan RefreshTokenLifetime { get; }
}

public sealed record AccessToken(string Token, DateTime ExpiresAt);
