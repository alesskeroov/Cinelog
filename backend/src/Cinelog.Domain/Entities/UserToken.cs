using Cinelog.Domain.Common;

namespace Cinelog.Domain.Entities;

public enum UserTokenPurpose
{
    EmailConfirmation,
    PasswordReset,
    EmailChange
}

/// <summary>
/// Emailə göndərilən birdəfəlik link tokeni (email təsdiqi, parol bərpası).
/// Refresh token kimi bazada yalnız SHA-256 hash-i saxlanır; istifadə olunanda UsedAt dolur.
/// </summary>
public sealed class UserToken : Entity
{
    private UserToken() { } // EF Core üçün

    public Guid UserId { get; private set; }
    public User User { get; private set; } = null!;
    public UserTokenPurpose Purpose { get; private set; }
    public string TokenHash { get; private set; } = null!;
    public DateTime CreatedAt { get; private set; }
    public DateTime ExpiresAt { get; private set; }
    public DateTime? UsedAt { get; private set; }

    public bool IsUsable(DateTime now) => UsedAt is null && ExpiresAt > now;

    public static UserToken Create(Guid userId, UserTokenPurpose purpose, string tokenHash, DateTime now, TimeSpan lifetime) => new()
    {
        UserId = userId,
        Purpose = purpose,
        TokenHash = tokenHash,
        CreatedAt = now,
        ExpiresAt = now.Add(lifetime)
    };

    public void MarkUsed(DateTime now) => UsedAt ??= now;
}
