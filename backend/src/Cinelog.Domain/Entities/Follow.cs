using Cinelog.Domain.Common;

namespace Cinelog.Domain.Entities;

/// <summary>Follower → Followee: "kim kimi izləyir". Açar: (FollowerId, FolloweeId).</summary>
public sealed class Follow
{
    private Follow() { } // EF Core üçün

    public Guid FollowerId { get; private set; }
    public User Follower { get; private set; } = null!;
    public Guid FolloweeId { get; private set; }
    public User Followee { get; private set; } = null!;
    public DateTime CreatedAt { get; private set; }

    public static Follow Create(Guid followerId, Guid followeeId, DateTime now)
    {
        if (followerId == followeeId)
            throw new DomainException("Özünü izləmək olmaz.");

        return new Follow { FollowerId = followerId, FolloweeId = followeeId, CreatedAt = now };
    }
}
