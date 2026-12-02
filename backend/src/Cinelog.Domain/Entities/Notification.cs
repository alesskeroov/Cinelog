using Cinelog.Domain.Common;

namespace Cinelog.Domain.Entities;

public enum NotificationType
{
    NewFollower = 1,
    RequestAccepted = 2,
}

/// <summary>
/// Bildiriş: Actor nəsə etdi, Recipient bunu görməlidir.
/// Eyni (Recipient, Actor, Type, Conversation) üçün tək sətir — təkrar hadisə yenisini yaratmır, köhnəsini "təzələyir".
/// </summary>
public sealed class Notification
{
    private Notification() { } // EF Core üçün

    public Guid Id { get; private set; }
    public Guid RecipientId { get; private set; }
    public User Recipient { get; private set; } = null!;
    public Guid ActorId { get; private set; }
    public User Actor { get; private set; } = null!;
    public NotificationType Type { get; private set; }
    public Guid? ConversationId { get; private set; }
    public DateTime CreatedAt { get; private set; }
    public DateTime? ReadAt { get; private set; }

    public static Notification Create(Guid recipientId, Guid actorId, NotificationType type, Guid? conversationId, DateTime now)
    {
        if (recipientId == actorId)
            throw new DomainException("Özünə bildiriş göndərmək olmaz.");

        return new Notification
        {
            Id = Guid.NewGuid(),
            RecipientId = recipientId,
            ActorId = actorId,
            Type = type,
            ConversationId = conversationId,
            CreatedAt = now,
        };
    }

    /// <summary>Hadisə təkrarlandı: siyahıda yuxarı qalxır və yenidən oxunmamış olur.</summary>
    public void Renew(DateTime now)
    {
        CreatedAt = now;
        ReadAt = null;
    }

    /// <summary>Oxundu. İlk oxunma vaxtı saxlanılır.</summary>
    public void MarkRead(DateTime now) => ReadAt ??= now;
}
