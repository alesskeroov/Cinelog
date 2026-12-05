using Cinelog.Domain.Common;

namespace Cinelog.Domain.Entities;

/// <summary>
/// Uzunömürlü "yeniləmə vəsiqəsi". Access token (15 dəq) bitəndə yenisini almaq üçün istifadə olunur.
/// Bazada tokenin özü yox, yalnız SHA-256 hash-i saxlanır — baza oğurlansa belə tokenlər işə yaramaz.
/// </summary>
public sealed class RefreshToken : Entity
{
    private RefreshToken() { } // EF Core üçün

    public Guid UserId { get; private set; }
    public User User { get; private set; } = null!;
    public string TokenHash { get; private set; } = null!;
    public DateTime CreatedAt { get; private set; }
    public DateTime ExpiresAt { get; private set; }
    public DateTime? RevokedAt { get; private set; }
    /// <summary>"Məni xatırla": true → cookie brauzer bağlansa da qalır; false → sessiya cookie-si, ömrü qısa.</summary>
    public bool IsPersistent { get; private set; } = true;

    public bool IsActive(DateTime now) => RevokedAt is null && ExpiresAt > now;

    public static RefreshToken Create(Guid userId, string tokenHash, DateTime now, TimeSpan lifetime, bool isPersistent = true) => new()
    {
        IsPersistent = isPersistent,
        UserId = userId,
        TokenHash = tokenHash,
        CreatedAt = now,
        ExpiresAt = now.Add(lifetime)
    };

    public void Revoke(DateTime now) => RevokedAt ??= now;
}
