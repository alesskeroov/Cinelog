namespace Cinelog.Domain.Entities;

/// <summary>Filmi bəyənmək (❤️). Qeyddən asılı deyil. Açar: (UserId, TitleId).</summary>
public sealed class TitleLike
{
    private TitleLike() { } // EF Core üçün

    public Guid UserId { get; private set; }
    public User User { get; private set; } = null!;
    public Guid TitleId { get; private set; }
    public Title Title { get; private set; } = null!;
    public DateTime CreatedAt { get; private set; }

    public static TitleLike Create(Guid userId, Guid titleId, DateTime now) =>
        new() { UserId = userId, TitleId = titleId, CreatedAt = now };
}

/// <summary>Başqasının rəyini bəyənmək. Rəy = mətni olan qeyd (LogEntry). Açar: (UserId, LogEntryId).</summary>
public sealed class ReviewLike
{
    private ReviewLike() { } // EF Core üçün

    public Guid UserId { get; private set; }
    public User User { get; private set; } = null!;
    public Guid LogEntryId { get; private set; }
    public LogEntry LogEntry { get; private set; } = null!;
    public DateTime CreatedAt { get; private set; }

    public static ReviewLike Create(Guid userId, Guid logEntryId, DateTime now) =>
        new() { UserId = userId, LogEntryId = logEntryId, CreatedAt = now };
}

/// <summary>Başqasının ictimai siyahısını bəyənmək. Açar: (UserId, ListId).</summary>
public sealed class ListLike
{
    private ListLike() { } // EF Core üçün

    public Guid UserId { get; private set; }
    public User User { get; private set; } = null!;
    public Guid ListId { get; private set; }
    public UserList List { get; private set; } = null!;
    public DateTime CreatedAt { get; private set; }

    public static ListLike Create(Guid userId, Guid listId, DateTime now) =>
        new() { UserId = userId, ListId = listId, CreatedAt = now };
}
