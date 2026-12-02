using Cinelog.Application.Abstractions;
using Cinelog.Application.Features.Conversations;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;
using Microsoft.IdentityModel.JsonWebTokens;

namespace Cinelog.Api.Hubs;

/// <summary>
/// Real vaxt kanalı: yalnız serverdən istifadəçiyə (mesaj REST ilə göndərilir — yoxlama və limit bir yerdə qalır).
/// Klient hadisələri: messageReceived, messageUpdated, messagesRead, messagesDelivered, typing, presenceChanged, countsChanged.
/// </summary>
[Authorize]
public sealed class ChatHub : Hub;

/// <summary>SignalR istifadəçini JWT-nin "sub" claim-i ilə tanısın (Clients.User(id) üçün).</summary>
internal sealed class SubClaimUserIdProvider : IUserIdProvider
{
    public string? GetUserId(HubConnectionContext connection) =>
        connection.User.FindFirst(JwtRegisteredClaimNames.Sub)?.Value;
}

internal sealed class SignalRChatNotifier(IHubContext<ChatHub> hub) : IChatNotifier
{
    public Task MessageReceivedAsync(Guid recipientId, MessageDto message, CancellationToken ct) =>
        hub.Clients.User(recipientId.ToString()).SendAsync("messageReceived", message, ct);

    public Task CountsChangedAsync(Guid userId, CancellationToken ct) =>
        hub.Clients.User(userId.ToString()).SendAsync("countsChanged", ct);

    public Task MessageUpdatedAsync(Guid recipientId, MessageDto message, CancellationToken ct) =>
        hub.Clients.User(recipientId.ToString()).SendAsync("messageUpdated", message, ct);

    public Task MessagesReadAsync(Guid recipientId, Guid conversationId, DateTime readAt, CancellationToken ct) =>
        hub.Clients.User(recipientId.ToString()).SendAsync("messagesRead", conversationId, readAt, ct);

    public Task MessagesDeliveredAsync(Guid recipientId, Guid conversationId, DateTime at, CancellationToken ct) =>
        hub.Clients.User(recipientId.ToString()).SendAsync("messagesDelivered", conversationId, at, ct);

    public Task TypingAsync(Guid recipientId, Guid conversationId, CancellationToken ct) =>
        hub.Clients.User(recipientId.ToString()).SendAsync("typing", conversationId, ct);

    public Task PresenceChangedAsync(Guid recipientId, string userName, bool online, CancellationToken ct) =>
        hub.Clients.User(recipientId.ToString()).SendAsync("presenceChanged", userName, online, ct);
}
