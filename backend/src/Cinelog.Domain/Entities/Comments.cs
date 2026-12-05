using Cinelog.Domain.Common;

namespace Cinelog.Domain.Entities;

/// <summary>Şərh mətni üçün ortaq qayda: boş ola bilməz, 1000 simvoldan uzun ola bilməz.</summary>
public static class CommentRules
{
    public const int BodyMaxLength = 1000;

    public static string Validate(string? body)
    {
        var trimmed = body?.Trim();
        if (string.IsNullOrEmpty(trimmed)) throw new DomainException("Şərh boş ola bilməz.");
        if (trimmed.Length > BodyMaxLength) throw new DomainException($"Şərh {BodyMaxLength} simvoldan uzun ola bilməz.");
        return trimmed;
    }
}

/// <summary>Rəyin altındakı şərh. Rəy = mətni olan qeyd (LogEntry).</summary>
public sealed class ReviewComment : Entity
{
    private ReviewComment() { } // EF Core üçün

    public Guid LogEntryId { get; private set; }
    public LogEntry LogEntry { get; private set; } = null!;
    public Guid AuthorId { get; private set; }
    public User Author { get; private set; } = null!;
    public string Body { get; private set; } = null!;
    public DateTime CreatedAt { get; private set; }

    public static ReviewComment Create(Guid logEntryId, Guid authorId, string? body, DateTime now) =>
        new() { LogEntryId = logEntryId, AuthorId = authorId, Body = CommentRules.Validate(body), CreatedAt = now };
}

/// <summary>Siyahının altındakı şərh.</summary>
public sealed class ListComment : Entity
{
    private ListComment() { } // EF Core üçün

    public Guid ListId { get; private set; }
    public UserList List { get; private set; } = null!;
    public Guid AuthorId { get; private set; }
    public User Author { get; private set; } = null!;
    public string Body { get; private set; } = null!;
    public DateTime CreatedAt { get; private set; }

    public static ListComment Create(Guid listId, Guid authorId, string? body, DateTime now) =>
        new() { ListId = listId, AuthorId = authorId, Body = CommentRules.Validate(body), CreatedAt = now };
}
