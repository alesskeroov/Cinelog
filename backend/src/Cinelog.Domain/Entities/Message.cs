using Cinelog.Domain.Common;

namespace Cinelog.Domain.Entities;

public sealed class Message : Entity
{
    public const int BodyMaxLength = 2000;

    private Message() { } // EF Core üçün

    public Guid ConversationId { get; private set; }
    public Guid SenderId { get; private set; }
    public string Body { get; private set; } = null!;
    public DateTime SentAt { get; private set; }
    /// <summary>Silinmiş sorğuya yazılıb: yalnız göndərən görür.</summary>
    public bool IsHidden { get; private set; }

    public static Message Create(Guid conversationId, Guid senderId, string body, bool hidden, DateTime now)
    {
        body = (body ?? string.Empty).Trim();
        if (body.Length is 0 or > BodyMaxLength)
            throw new DomainException($"Mesaj 1–{BodyMaxLength} simvol olmalıdır.");

        return new Message { ConversationId = conversationId, SenderId = senderId, Body = body, IsHidden = hidden, SentAt = now };
    }
}

/// <summary>İstifadəçi söhbəti nə vaxta qədər oxuyub (oxunmamışları saymaq üçün). Açar: (ConversationId, UserId).</summary>
public sealed class ConversationRead
{
    private ConversationRead() { }

    public Guid ConversationId { get; private set; }
    public Guid UserId { get; private set; }
    public DateTime LastReadAt { get; private set; }

    public static ConversationRead Create(Guid conversationId, Guid userId, DateTime now) =>
        new() { ConversationId = conversationId, UserId = userId, LastReadAt = now };

    public void MarkRead(DateTime now) => LastReadAt = now;
}
