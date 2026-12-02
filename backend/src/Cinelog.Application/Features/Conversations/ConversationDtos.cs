using Cinelog.Application.Common;
using Cinelog.Domain.Enums;

namespace Cinelog.Application.Features.Conversations;

/// <summary>
/// Söhbət siyahısındakı element. RequestMessagesLeft yalnız göndərənin cavabsız sorğusunda doludur.
/// OtherOnline sorğu vəziyyətində həmişə false-dur. MyLastReadAt — "oxunmamışlar" xəttinin yeri üçün.
/// </summary>
public sealed record ConversationDto(
    Guid Id, UserSummaryDto Other, ConversationStatus Status, bool IsInitiator,
    MessagePreviewDto? LastMessage, DateTime LastMessageAt, int Unread, int? RequestMessagesLeft,
    bool OtherOnline, DateTime? MyLastReadAt);

/// <summary>Siyahıdakı önizləmə: silinibsə IsDeleted; film mesajıdırsa TitleName.</summary>
public sealed record MessagePreviewDto(string Body, bool IsMine, DateTime SentAt, bool IsDeleted, string? TitleName);

/// <summary>
/// Status yalnız mənim mesajlarımda doludur: "sent" | "delivered" | "seen" (sorğu vəziyyətində həmişə "sent").
/// Silinmiş mesajda Body boşdur, Title null-dur.
/// </summary>
public sealed record MessageDto(
    Guid Id, Guid ConversationId, string SenderUserName, string Body, DateTime SentAt, bool IsMine,
    DateTime? EditedAt, bool IsDeleted, string? Status, MessageTitleDto? Title);

/// <summary>Söhbətdə paylaşılan film. SenderRating — göndərənin bu filmə indiki qiyməti (canlı).</summary>
public sealed record MessageTitleDto(
    Guid Id, string Name, int? Year, string? PosterPath, string? BackdropPath, MediaType MediaType, decimal? SenderRating);

public sealed record StartConversationRequest(string UserName, string? Body, Guid? TitleId = null);

public sealed record SendMessageRequest(string? Body, Guid? TitleId = null);

public sealed record EditMessageRequest(string Body);

/// <summary>Söhbət başlığı: uyğunluq faizi (ortaq film azdırsa null) və ən çox 4 ortaq film.</summary>
public sealed record ConversationMatchDto(int? Percent, int SharedCount, IReadOnlyList<TitleRefDto> Titles);

public sealed record CountsDto(int PendingRequests, int UnreadMessages, int UnreadNotifications);
