using Cinelog.Application.Abstractions;
using Cinelog.Application.Common;
using Cinelog.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace Cinelog.Application.Features.Notifications;

/// <summary>
/// Bildirişlər: siyahı, "hamısını oxu" və digər servislər üçün yaratma köməkçisi.
/// Bloklanmış tərəflə olan bildirişlər nə siyahıda, nə də sayda görünür.
/// </summary>
public sealed class NotificationService(IAppDbContext db, ICurrentUser currentUser, TimeProvider time)
{
    private const int PageSize = 30;

    private DateTime Now => time.GetUtcNow().UtcDateTime;

    /// <summary>Mənə görünən bildirişlər: blok olan tərəflərinki çıxılır.</summary>
    private IQueryable<Notification> VisibleTo(Guid me) =>
        db.Notifications.Where(n => n.RecipientId == me)
            .Where(n => !db.Blocks.Any(b =>
                (b.BlockerId == n.RecipientId && b.BlockedId == n.ActorId) || (b.BlockerId == n.ActorId && b.BlockedId == n.RecipientId)));

    public async Task<PagedResult<NotificationDto>> ListAsync(int page, CancellationToken ct)
    {
        var me = currentUser.RequiredId;
        page = Math.Max(page, 1);

        var rows = await VisibleTo(me).AsNoTracking()
            .OrderByDescending(n => n.CreatedAt).ThenBy(n => n.Id)
            .Skip((page - 1) * PageSize).Take(PageSize + 1)
            .Select(n => new
            {
                n.Id, n.Type, n.ConversationId, n.CreatedAt, n.ReadAt,
                n.Actor.UserName, n.Actor.DisplayName, n.Actor.AvatarUrl,
                IsFollowing = db.Follows.Any(f => f.FollowerId == me && f.FolloweeId == n.ActorId),
            })
            .ToListAsync(ct);

        var items = rows.Take(PageSize).Select(r => new NotificationDto(
            r.Id, ToApi(r.Type), new NotificationActorDto(r.UserName, r.DisplayName, r.AvatarUrl, r.IsFollowing),
            r.ConversationId, r.CreatedAt, r.ReadAt != null)).ToList();
        return new PagedResult<NotificationDto>(items, page, rows.Count > PageSize);
    }

    public async Task MarkAllReadAsync(CancellationToken ct)
    {
        var me = currentUser.RequiredId;
        var now = Now;
        await db.Notifications.Where(n => n.RecipientId == me && n.ReadAt == null)
            .ExecuteUpdateAsync(s => s.SetProperty(n => n.ReadAt, now), ct);
    }

    public Task<int> CountUnreadAsync(Guid userId, CancellationToken ct) =>
        VisibleTo(userId).CountAsync(n => n.ReadAt == null, ct);

    /// <summary>
    /// Bildiriş yarat və ya mövcudunu təzələ (spam qoruması). SaveChanges çağırmır — çağıran öz dəyişiklikləri ilə birlikdə saxlayır,
    /// sonra alıcıya IChatNotifier.CountsChangedAsync göndərir.
    /// </summary>
    public async Task UpsertAsync(Guid recipientId, Guid actorId, NotificationType type, Guid? conversationId, CancellationToken ct)
    {
        var existing = await db.Notifications.FirstOrDefaultAsync(n =>
            n.RecipientId == recipientId && n.ActorId == actorId && n.Type == type && n.ConversationId == conversationId, ct);

        if (existing is null) db.Notifications.Add(Notification.Create(recipientId, actorId, type, conversationId, Now));
        else existing.Renew(Now);
    }

    private static string ToApi(NotificationType type) => type switch
    {
        NotificationType.NewFollower => "newFollower",
        NotificationType.RequestAccepted => "requestAccepted",
        _ => type.ToString(),
    };
}
