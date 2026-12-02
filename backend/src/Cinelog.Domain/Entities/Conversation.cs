using Cinelog.Domain.Common;
using Cinelog.Domain.Enums;

namespace Cinelog.Domain.Entities;

/// <summary>
/// İki nəfər arasında YEGANƏ söhbət (cüt Id-lərə görə sıralanır → unikal).
/// Sorğu qaydaları burada, domain-dədir (servisdə yox) — unit testlə yoxlanılır.
/// </summary>
public sealed class Conversation : Entity
{
    public const int RequestMessageLimit = 3;

    private Conversation() { } // EF Core üçün

    public Guid UserLowId { get; private set; }
    public Guid UserHighId { get; private set; }
    public Guid InitiatorId { get; private set; }
    public ConversationStatus Status { get; private set; }
    /// <summary>Qəbul edən sorğunu silib: onun siyahısında görünmür, göndərənin mesajları gizli saxlanılır.</summary>
    public DateTime? DeclinedAt { get; private set; }
    public DateTime CreatedAt { get; private set; }
    public DateTime LastMessageAt { get; private set; }

    public Guid RecipientId => InitiatorId == UserLowId ? UserHighId : UserLowId;

    public static Conversation Start(Guid initiatorId, Guid recipientId, bool mutualFollow, DateTime now)
    {
        if (initiatorId == recipientId)
            throw new DomainException("Özünə mesaj yazmaq olmaz.");

        var (low, high) = initiatorId.CompareTo(recipientId) < 0 ? (initiatorId, recipientId) : (recipientId, initiatorId);
        return new Conversation
        {
            UserLowId = low, UserHighId = high, InitiatorId = initiatorId,
            Status = mutualFollow ? ConversationStatus.Active : ConversationStatus.Request,
            CreatedAt = now, LastMessageAt = now
        };
    }

    public bool Involves(Guid userId) => userId == UserLowId || userId == UserHighId;

    public Guid OtherOf(Guid userId) => userId == UserLowId ? UserHighId : UserLowId;

    /// <summary>
    /// Mesaj göndərmə qaydası.
    /// initiatorMessageCount — göndərənin bu söhbətdə artıq yazdığı mesajlar (gizlilər də daxil).
    /// </summary>
    public SendOutcome Send(Guid senderId, int initiatorMessageCount, bool mutualFollow, DateTime now)
    {
        if (!Involves(senderId))
            throw new DomainException("Bu söhbətin iştirakçısı deyilsən.");

        if (Status == ConversationStatus.Request)
        {
            if (mutualFollow || senderId == RecipientId)
            {
                // Razılıq: qəbul edən cavab yazdı və ya qarşılıqlı izləmə yarandı
                Status = ConversationStatus.Active;
                DeclinedAt = null;
            }
            else
            {
                if (initiatorMessageCount >= RequestMessageLimit) return SendOutcome.LimitReached;
                LastMessageAt = now;
                return DeclinedAt is null ? SendOutcome.Visible : SendOutcome.Hidden;
            }
        }

        LastMessageAt = now;
        return SendOutcome.Visible;
    }

    /// <summary>Qəbul edən sorğunu silir (göndərən xəbər tutmur).</summary>
    public void Decline(Guid userId, DateTime now)
    {
        if (Status != ConversationStatus.Request || userId != RecipientId)
            throw new DomainException("Yalnız sənə gələn sorğunu silmək olar.");
        DeclinedAt = now;
    }
}
