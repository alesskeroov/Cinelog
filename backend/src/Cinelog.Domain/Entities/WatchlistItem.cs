namespace Cinelog.Domain.Entities;

/// <summary>"İzləyəcəyəm" siyahısındakı bir başlıq. Açar: (UserId, TitleId).</summary>
public sealed class WatchlistItem
{
    private WatchlistItem() { } // EF Core üçün

    public Guid UserId { get; private set; }
    public User User { get; private set; } = null!;
    public Guid TitleId { get; private set; }
    public Title Title { get; private set; } = null!;
    public DateTime AddedAt { get; private set; }

    public static WatchlistItem Create(Guid userId, Guid titleId, DateTime now) =>
        new() { UserId = userId, TitleId = titleId, AddedAt = now };
}
