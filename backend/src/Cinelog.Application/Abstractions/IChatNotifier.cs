using Cinelog.Application.Features.Conversations;

namespace Cinelog.Application.Abstractions;

/// <summary>Real vaxt xəbərdarlıqları (həyata keçirən: Api qatında SignalR hub).</summary>
public interface IChatNotifier
{
    /// <summary>Qəbul edənə yeni mesaj (mesaj onun baxışından: IsMine = false).</summary>
    Task MessageReceivedAsync(Guid recipientId, MessageDto message, CancellationToken ct);

    /// <summary>İstifadəçinin sayğacları (sorğular, oxunmamışlar) dəyişdi — yenidən soruşsun.</summary>
    Task CountsChangedAsync(Guid userId, CancellationToken ct);

    /// <summary>Admin istifadəçini banladı: onun açıq səhifələri çıxış etsin.</summary>
    Task SessionEndedAsync(Guid userId, CancellationToken ct);

    /// <summary>Mesaj redaktə olundu və ya silindi (qəbul edənin baxışından).</summary>
    Task MessageUpdatedAsync(Guid recipientId, MessageDto message, CancellationToken ct);

    /// <summary>Qarşı tərəf söhbəti readAt anına qədər oxudu → mənim mesajlarım "görüldü".</summary>
    Task MessagesReadAsync(Guid recipientId, Guid conversationId, DateTime readAt, CancellationToken ct);

    /// <summary>Mənim mesajlarım qarşı tərəfə çatdı (at anına qədər göndərilənlər).</summary>
    Task MessagesDeliveredAsync(Guid recipientId, Guid conversationId, DateTime at, CancellationToken ct);

    /// <summary>Qarşı tərəf bu söhbətdə yazır.</summary>
    Task TypingAsync(Guid recipientId, Guid conversationId, CancellationToken ct);

    /// <summary>Həmsöhbət onlayn oldu / çıxdı.</summary>
    Task PresenceChangedAsync(Guid recipientId, string userName, bool online, CancellationToken ct);
}
