using Cinelog.Application.Abstractions;
using Cinelog.Domain.Enums;
using Microsoft.EntityFrameworkCore;

namespace Cinelog.Application.Features.Conversations;

/// <summary>
/// Hub hadisələrinin məntiqi: onlayn/oflayn, qoşulanda "çatdı", "yazır…".
/// Hamısı yalnız AKTİV və bloksuz söhbətlərdə qarşı tərəfə gedir (sorğuda göndərən heç nə görməməlidir).
/// İstifadəçi Id-si hub-dan gəlir (ICurrentUser HTTP sorğusu üçündür).
/// </summary>
public sealed class ChatPresenceService(IAppDbContext db, IChatNotifier notifier, IPresenceTracker presence, TimeProvider time)
{
    public async Task OnConnectedAsync(Guid userId, CancellationToken ct)
    {
        if (presence.Connected(userId))
            await NotifyPartnersAsync(userId, online: true, ct);
        await DeliverPendingAsync(userId, ct);
    }

    public async Task OnDisconnectedAsync(Guid userId, CancellationToken ct)
    {
        if (presence.Disconnected(userId))
            await NotifyPartnersAsync(userId, online: false, ct);
    }

    /// <summary>Qarşı tərəfə "yazır…". Söhbət uyğun deyilsə səssizcə heç nə etmir (klientə xəta lazım deyil).</summary>
    public async Task TypingAsync(Guid userId, Guid conversationId, CancellationToken ct)
    {
        var other = await ActiveConversations(userId)
            .Where(c => c.Id == conversationId)
            .Select(c => (Guid?)(c.UserLowId == userId ? c.UserHighId : c.UserLowId))
            .FirstOrDefaultAsync(ct);
        if (other is { } id) await notifier.TypingAsync(id, conversationId, ct);
    }

    /// <summary>Mənə gələn, hələ çatmamış görünən mesajlar → çatdı; göndərənlərə söhbət üzrə xəbər.</summary>
    private async Task DeliverPendingAsync(Guid userId, CancellationToken ct)
    {
        var now = time.GetUtcNow().UtcDateTime;
        var pending = await db.Messages
            .Where(m => m.SenderId != userId && !m.IsHidden && m.DeliveredAt == null)
            .Where(m => db.Conversations.Any(c => c.Id == m.ConversationId && (c.UserLowId == userId || c.UserHighId == userId)))
            .ToListAsync(ct);
        if (pending.Count == 0) return;

        foreach (var m in pending) m.MarkDelivered(now);
        await db.SaveChangesAsync(ct);

        var activeIds = await ActiveConversations(userId).Select(c => c.Id).ToListAsync(ct);
        foreach (var group in pending.Where(m => activeIds.Contains(m.ConversationId)).GroupBy(m => (m.ConversationId, m.SenderId)))
            await notifier.MessagesDeliveredAsync(group.Key.SenderId, group.Key.ConversationId, now, ct);
    }

    private async Task NotifyPartnersAsync(Guid userId, bool online, CancellationToken ct)
    {
        var userName = await db.Users.Where(u => u.Id == userId).Select(u => u.UserName).FirstOrDefaultAsync(ct);
        if (userName is null) return;

        var partners = await ActiveConversations(userId)
            .Select(c => c.UserLowId == userId ? c.UserHighId : c.UserLowId)
            .ToListAsync(ct);
        foreach (var p in partners) await notifier.PresenceChangedAsync(p, userName, online, ct);
    }

    /// <summary>İstifadəçinin aktiv, bloksuz söhbətləri.</summary>
    private IQueryable<Domain.Entities.Conversation> ActiveConversations(Guid userId) =>
        db.Conversations.AsNoTracking()
            .Where(c => (c.UserLowId == userId || c.UserHighId == userId) && c.Status == ConversationStatus.Active)
            .Where(c => !db.Blocks.Any(b =>
                (b.BlockerId == c.UserLowId && b.BlockedId == c.UserHighId) || (b.BlockerId == c.UserHighId && b.BlockedId == c.UserLowId)));
}
