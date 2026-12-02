using Cinelog.Application.Common;
using Cinelog.Domain.Enums;

namespace Cinelog.Application.Features.Conversations;

/// <summary>Söhbət siyahısındakı element. RequestMessagesLeft yalnız göndərənin cavabsız sorğusunda doludur.</summary>
public sealed record ConversationDto(
    Guid Id, UserSummaryDto Other, ConversationStatus Status, bool IsInitiator,
    MessagePreviewDto? LastMessage, DateTime LastMessageAt, int Unread, int? RequestMessagesLeft);

public sealed record MessagePreviewDto(string Body, bool IsMine, DateTime SentAt);

public sealed record MessageDto(Guid Id, Guid ConversationId, string SenderUserName, string Body, DateTime SentAt, bool IsMine);

public sealed record StartConversationRequest(string UserName, string Body);

public sealed record SendMessageRequest(string Body);

public sealed record CountsDto(int PendingRequests, int UnreadMessages, int UnreadNotifications);
