using Cinelog.Application.Abstractions;
using Cinelog.Application.Common;
using Cinelog.Application.Common.Exceptions;
using Cinelog.Application.Features.Matching;
using Cinelog.Application.Features.Moderation;
using Cinelog.Application.Features.Notifications;
using Cinelog.Domain.Entities;
using Cinelog.Domain.Enums;
using Microsoft.EntityFrameworkCore;

namespace Cinelog.Application.Features.Conversations;

/// <summary>
/// Söhbətlər. Qaydalar Conversation domain-dədir; burada: kim kimə yaza bilər (uyğunluq, gizlilik, blok),
/// görünürlük (silinmiş sorğu, gizli mesajlar) və real vaxt xəbərdarlıqları.
/// </summary>
public sealed class ConversationService(
    IAppDbContext db,
    IMatchingQueries matching,
    IChatNotifier notifier,
    NotificationService notifications,
    ICurrentUser currentUser,
    TimeProvider time)
{
    public const int MinRequestPercent = 50;
    private const int PageSize = 50;
    private const string NotFound = "Söhbət tapılmadı.";

    private DateTime Now => time.GetUtcNow().UtcDateTime;
    private Guid Me => currentUser.RequiredId;

    // --- Başlatmaq ---

    public async Task<ConversationDto> StartAsync(StartConversationRequest request, CancellationToken ct)
    {
        var me = Me;
        var target = await db.Users.AsNoTracking().FirstOrDefaultAsync(u => u.UserName == request.UserName, ct);
        if (target is null || target.Id == me || await db.IsBlockedAsync(me, target.Id, ct))
            throw new NotFoundException("İstifadəçi tapılmadı.");

        var conversation = await FindPairAsync(me, target.Id, ct);
        if (conversation is null)
        {
            var mutual = await IsMutualFollowAsync(me, target.Id, ct);
            if (!mutual) await EnsureCanRequestAsync(me, target, ct);

            conversation = Conversation.Start(me, target.Id, mutual, Now);
            db.Conversations.Add(conversation);
            try
            {
                await db.SaveChangesAsync(ct);
            }
            catch (DbUpdateException)
            {
                // Eyni anda qarşı tərəf də yazmağa başladı (unikal cüt): onun söhbətindən istifadə edirik
                db.Conversations.Entry(conversation).State = EntityState.Detached;
                conversation = await FindPairAsync(me, target.Id, ct) ?? throw new ConflictException("Yenidən cəhd et.");
            }
        }

        await SendCoreAsync(conversation, request.Body, ct);
        return await GetAsync(conversation.Id, ct);
    }

    /// <summary>Qarşılıqlı izləmə yoxdursa: hər ikisi kəşfdə görünür və uyğunluq ≥ 50% (≥ 5 ortaq film).</summary>
    private async Task EnsureCanRequestAsync(Guid me, User target, CancellationToken ct)
    {
        var meDiscoverable = await db.Users.Where(u => u.Id == me).Select(u => u.IsDiscoverable).FirstAsync(ct);
        if (!meDiscoverable || !target.IsDiscoverable)
            throw new ConflictException("Bu istifadəçiyə yalnız qarşılıqlı izləmə ilə yazmaq olar.");

        var pair = await matching.GetPairAsync(me, target.Id, ct);
        if (pair.SharedCount < MatchingRules.MinSharedTitles || (pair.Percent ?? 0) < MinRequestPercent)
            throw new ConflictException($"Mesaj sorğusu üçün uyğunluq ən azı {MinRequestPercent}% olmalıdır.");
    }

    // --- Mesajlar ---

    public async Task<MessageDto> SendAsync(Guid conversationId, SendMessageRequest request, CancellationToken ct)
    {
        var conversation = await FindVisibleAsync(conversationId, track: true, ct);
        return await SendCoreAsync(conversation, request.Body, ct);
    }

    private async Task<MessageDto> SendCoreAsync(Conversation conversation, string body, CancellationToken ct)
    {
        var me = Me;
        var other = conversation.OtherOf(me);
        if (await db.IsBlockedAsync(me, other, ct)) throw new NotFoundException(NotFound);

        var sentByMe = await db.Messages.CountAsync(m => m.ConversationId == conversation.Id && m.SenderId == me, ct);
        var mutual = await IsMutualFollowAsync(me, other, ct);

        var wasRequest = conversation.Status == ConversationStatus.Request;
        var outcome = conversation.Send(me, sentByMe, mutual, Now);
        if (outcome == SendOutcome.LimitReached)
            throw new ConflictException($"Cavab gələnə qədər {Conversation.RequestMessageLimit} mesaj göndərə bilərsən.");

        // Sorğunu alan cavab yazdı → sorğu qəbul edildi: göndərənə bildiriş
        var accepted = wasRequest && conversation.Status == ConversationStatus.Active && me == conversation.RecipientId;
        if (accepted)
            await notifications.UpsertAsync(conversation.InitiatorId, me, NotificationType.RequestAccepted, conversation.Id, ct);

        var message = Message.Create(conversation.Id, me, body, null, outcome == SendOutcome.Hidden, Now);
        db.Messages.Add(message);
        await MarkReadCoreAsync(conversation.Id, me, ct);   // öz mesajım oxunmuş sayılır
        await db.SaveChangesAsync(ct);
        if (accepted) await notifier.CountsChangedAsync(conversation.InitiatorId, ct);

        var meName = await db.Users.Where(u => u.Id == me).Select(u => u.UserName).FirstAsync(ct);
        if (outcome == SendOutcome.Visible)
        {
            await notifier.MessageReceivedAsync(other, ToDto(message, meName, isMine: false), ct);
            await notifier.CountsChangedAsync(other, ct);
        }
        return ToDto(message, meName, isMine: true);
    }

    /// <summary>Son mesajlar (köhnədən yeniyə). before: daha köhnələri yükləmək üçün.</summary>
    public async Task<IReadOnlyList<MessageDto>> GetMessagesAsync(Guid conversationId, DateTime? before, CancellationToken ct)
    {
        var me = Me;
        await FindVisibleAsync(conversationId, track: false, ct);

        var page = await db.Messages.AsNoTracking()
            .Where(m => m.ConversationId == conversationId && (!m.IsHidden || m.SenderId == me))
            .Where(m => before == null || m.SentAt < before)
            .OrderByDescending(m => m.SentAt).ThenByDescending(m => m.Id)
            .Take(PageSize)
            .Join(db.Users, m => m.SenderId, u => u.Id,
                (m, u) => new MessageDto(m.Id, m.ConversationId, u.UserName, m.Body, m.SentAt, m.SenderId == me))
            .ToListAsync(ct);

        page.Reverse();
        return page;
    }

    public async Task MarkReadAsync(Guid conversationId, CancellationToken ct)
    {
        await FindVisibleAsync(conversationId, track: false, ct);
        await MarkReadCoreAsync(conversationId, Me, ct);
        await db.SaveChangesAsync(ct);
        await notifier.CountsChangedAsync(Me, ct);
    }

    private async Task MarkReadCoreAsync(Guid conversationId, Guid userId, CancellationToken ct)
    {
        var read = await db.ConversationReads.FirstOrDefaultAsync(r => r.ConversationId == conversationId && r.UserId == userId, ct);
        if (read is null) db.ConversationReads.Add(ConversationRead.Create(conversationId, userId, Now));
        else read.MarkRead(Now);
    }

    /// <summary>Qəbul edən sorğunu silir. Göndərən xəbər tutmur.</summary>
    public async Task DeclineAsync(Guid conversationId, CancellationToken ct)
    {
        var conversation = await FindVisibleAsync(conversationId, track: true, ct);
        conversation.Decline(Me, Now);
        await db.SaveChangesAsync(ct);
        await notifier.CountsChangedAsync(Me, ct);
    }

    // --- Siyahılar ---

    public async Task<ConversationDto> GetAsync(Guid conversationId, CancellationToken ct)
    {
        await FindVisibleAsync(conversationId, track: false, ct);
        return (await ProjectAsync(VisibleTo(Me).Where(c => c.Id == conversationId), ct)).Single();
    }

    /// <summary>inbox: aktiv söhbətlər + mənim göndərdiyim sorğular; requests: mənə gələn sorğular.</summary>
    public async Task<IReadOnlyList<ConversationDto>> ListAsync(string box, CancellationToken ct)
    {
        var me = Me;
        var query = VisibleTo(me);
        query = box == "requests"
            ? query.Where(c => c.Status == ConversationStatus.Request && c.InitiatorId != me)
            : query.Where(c => c.Status == ConversationStatus.Active || c.InitiatorId == me);
        return await ProjectAsync(query.OrderByDescending(c => c.LastMessageAt), ct);
    }

    public async Task<CountsDto> GetCountsAsync(CancellationToken ct)
    {
        var me = Me;
        var visible = VisibleTo(me);
        var pending = await visible.CountAsync(c => c.Status == ConversationStatus.Request && c.InitiatorId != me, ct);
        var unread = await visible
            .Where(c => c.Status == ConversationStatus.Active)
            .SelectMany(c => db.Messages.Where(m => m.ConversationId == c.Id && m.SenderId != me && !m.IsHidden
                && m.SentAt > (db.ConversationReads.Where(r => r.ConversationId == c.Id && r.UserId == me)
                    .Select(r => (DateTime?)r.LastReadAt).FirstOrDefault() ?? DateTime.MinValue)))
            .CountAsync(ct);
        return new CountsDto(pending, unread, await notifications.CountUnreadAsync(me, ct));
    }

    // --- Köməkçilər ---

    /// <summary>Mənim görə bildiyim söhbətlər: iştirakçıyam, mənə gələn silinmiş sorğu deyil, blok yoxdur.</summary>
    private IQueryable<Conversation> VisibleTo(Guid me) =>
        db.Conversations.AsNoTracking()
            .Where(c => c.UserLowId == me || c.UserHighId == me)
            .Where(c => !(c.Status == ConversationStatus.Request && c.DeclinedAt != null && c.InitiatorId != me))
            .Where(c => !db.Blocks.Any(b =>
                (b.BlockerId == c.UserLowId && b.BlockedId == c.UserHighId) || (b.BlockerId == c.UserHighId && b.BlockedId == c.UserLowId)));

    private async Task<Conversation> FindVisibleAsync(Guid id, bool track, CancellationToken ct)
    {
        var visible = await VisibleTo(Me).AnyAsync(c => c.Id == id, ct);
        if (!visible) throw new NotFoundException(NotFound);
        var query = track ? db.Conversations : db.Conversations.AsNoTracking();
        return await query.FirstAsync(c => c.Id == id, ct);
    }

    private Task<Conversation?> FindPairAsync(Guid a, Guid b, CancellationToken ct)
    {
        var (low, high) = a.CompareTo(b) < 0 ? (a, b) : (b, a);
        return db.Conversations.FirstOrDefaultAsync(c => c.UserLowId == low && c.UserHighId == high, ct);
    }

    private async Task<bool> IsMutualFollowAsync(Guid a, Guid b, CancellationToken ct) =>
        await db.Follows.CountAsync(f => (f.FollowerId == a && f.FolloweeId == b) || (f.FollowerId == b && f.FolloweeId == a), ct) == 2;

    private async Task<IReadOnlyList<ConversationDto>> ProjectAsync(IQueryable<Conversation> query, CancellationToken ct)
    {
        var me = Me;
        var rows = await query.Select(c => new
        {
            c.Id, c.Status, c.InitiatorId, c.LastMessageAt,
            Other = db.Users.Where(u => u.Id == (c.UserLowId == me ? c.UserHighId : c.UserLowId))
                .Select(u => new UserSummaryDto(u.UserName, u.DisplayName, u.AvatarUrl)).First(),
            Last = db.Messages.Where(m => m.ConversationId == c.Id && (!m.IsHidden || m.SenderId == me))
                .OrderByDescending(m => m.SentAt).ThenByDescending(m => m.Id)
                .Select(m => new MessagePreviewDto(m.Body, m.SenderId == me, m.SentAt)).FirstOrDefault(),
            Unread = db.Messages.Count(m => m.ConversationId == c.Id && m.SenderId != me && !m.IsHidden
                && m.SentAt > (db.ConversationReads.Where(r => r.ConversationId == c.Id && r.UserId == me)
                    .Select(r => (DateTime?)r.LastReadAt).FirstOrDefault() ?? DateTime.MinValue)),
            MineCount = db.Messages.Count(m => m.ConversationId == c.Id && m.SenderId == me),
        }).ToListAsync(ct);

        return rows.Select(r => new ConversationDto(
            r.Id, r.Other, r.Status, r.InitiatorId == me, r.Last, r.LastMessageAt, r.Unread,
            r.Status == ConversationStatus.Request && r.InitiatorId == me
                ? Math.Max(0, Conversation.RequestMessageLimit - r.MineCount) : null)).ToList();
    }

    private static MessageDto ToDto(Message m, string senderUserName, bool isMine) =>
        new(m.Id, m.ConversationId, senderUserName, m.Body, m.SentAt, isMine);
}
