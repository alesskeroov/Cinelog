namespace Cinelog.Application.Features.Notifications;

/// <summary>Bildirişi edən şəxs. IsFollowing: mən onu izləyirəmmi ("Geri izlə" düyməsi üçün, canlı hesablanır).</summary>
public sealed record NotificationActorDto(string UserName, string? DisplayName, string? AvatarUrl, bool IsFollowing);

/// <summary>Type: "newFollower" | "requestAccepted".</summary>
public sealed record NotificationDto(
    Guid Id, string Type, NotificationActorDto Actor, Guid? ConversationId, DateTime CreatedAt, bool IsRead);
