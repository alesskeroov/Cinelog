using Cinelog.Domain.Common;

namespace Cinelog.Domain.Entities;

/// <summary>"Ən sevdiyim 4 film": profildə sabit sıra ilə göstərilir. Açar: (UserId, Position).</summary>
public sealed class FavoriteTitle
{
    public const int MaxCount = 4;

    private FavoriteTitle() { } // EF Core üçün

    public Guid UserId { get; private set; }
    public User User { get; private set; } = null!;
    public int Position { get; private set; }
    public Guid TitleId { get; private set; }
    public Title Title { get; private set; } = null!;
    public DateTime CreatedAt { get; private set; }

    public static FavoriteTitle Create(Guid userId, Guid titleId, int position, DateTime now)
    {
        if (position is < 1 or > MaxCount)
            throw new DomainException($"Sevimli film mövqeyi 1–{MaxCount} olmalıdır.");

        return new FavoriteTitle { UserId = userId, TitleId = titleId, Position = position, CreatedAt = now };
    }
}
