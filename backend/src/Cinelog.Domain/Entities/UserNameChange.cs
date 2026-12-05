using Cinelog.Domain.Common;

namespace Cinelog.Domain.Entities;

/// <summary>
/// İstifadəçinin köhnə adı. Köhnə profil linki (/u/köhnəad) açılanda yeni ada yönləndirmək üçün saxlanılır.
/// Ad başqası tərəfindən götürülübsə, yönləndirmə işləmir — həmin adın indiki sahibi üstündür.
/// </summary>
public sealed class UserNameChange : Entity
{
    private UserNameChange() { } // EF Core üçün

    public Guid UserId { get; private set; }
    public User User { get; private set; } = null!;
    public string OldUserName { get; private set; } = null!;
    public DateTime ChangedAt { get; private set; }

    public static UserNameChange Create(Guid userId, string oldUserName, DateTime now) =>
        new() { UserId = userId, OldUserName = oldUserName, ChangedAt = now };
}
