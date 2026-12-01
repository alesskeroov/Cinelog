using Cinelog.Application.Features.Conversations;

namespace Cinelog.Application.Abstractions;

/// <summary>Real vaxt xəbərdarlıqları (həyata keçirən: Api qatında SignalR hub).</summary>
public interface IChatNotifier
{
    /// <summary>Qəbul edənə yeni mesaj (mesaj onun baxışından: IsMine = false).</summary>
    Task MessageReceivedAsync(Guid recipientId, MessageDto message, CancellationToken ct);

    /// <summary>İstifadəçinin sayğacları (sorğular, oxunmamışlar) dəyişdi — yenidən soruşsun.</summary>
    Task CountsChangedAsync(Guid userId, CancellationToken ct);
}
