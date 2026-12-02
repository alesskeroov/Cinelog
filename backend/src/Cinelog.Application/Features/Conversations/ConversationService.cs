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
    IPresenceTracker presence,
    ICurrentUser currentUser,
    TimeProvider time)
{
    public const int MinRequestPercent = 50;
    private const int PageSize = 50;
    private const int MatchTitlesLimit = 4;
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

        await SendCoreAsync(conversation, request.Body, request.TitleId, ct);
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
        return await SendCoreAsync(conversation, request.Body, request.TitleId, ct);
    }

    private async Task<MessageDto> SendCoreAsync(Conversation conversation, string? body, Guid? titleId, CancellationToken ct)
    {
        var me = Me;
        var other = conversation.OtherOf(me);
        if (await db.IsBlockedAsync(me, other, ct)) throw new NotFoundException(NotFound);
        if (titleId is { } tid && !await db.Titles.AnyAsync(t => t.Id == tid, ct))
            throw new NotFoundException("Film tapılmadı.");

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

        var message = Message.Create(conversation.Id, me, body, titleId, outcome == SendOutcome.Hidden, Now);
        if (outcome == SendOutcome.Visible && presence.IsOnline(other)) message.MarkDelivered(Now);   // ✓✓ dərhal
        db.Messages.Add(message);
        await MarkReadCoreAsync(conversation.Id, me, ct);   // öz mesajım oxunmuş sayılır
        await db.SaveChangesAsync(ct);
        if (accepted) await notifier.CountsChangedAsync(conversation.InitiatorId, ct);

        var row = await LoadRowAsync(message.Id, ct);
        if (outcome == SendOutcome.Visible)
        {
            await notifier.MessageReceivedAsync(other, MessageProjection.ToDto(row, other, false, null), ct);
            await notifier.CountsChangedAsync(other, ct);
        }
        return await ToViewerDtoAsync(row, conversation, ct);
    }

    /// <summary>
    /// Son mesajlar (köhnədən yeniyə). before + beforeId: bu mesajdan köhnələri yükləmək üçün
    /// (eyni anda göndərilmiş mesajlar Id ilə ayrılır — heç biri itmir).
    /// </summary>
    public async Task<IReadOnlyList<MessageDto>> GetMessagesAsync(Guid conversationId, DateTime? before, Guid? beforeId, CancellationToken ct)
    {
        var me = Me;
        var conversation = await FindVisibleAsync(conversationId, track: false, ct);

        var query = db.Messages.AsNoTracking()
            .Where(m => m.ConversationId == conversationId && (!m.IsHidden || m.SenderId == me));
        if (before is { } b)
        {
            var utc = DateTime.SpecifyKind(b.ToUniversalTime(), DateTimeKind.Utc);
            query = beforeId is { } bid
                ? query.Where(m => m.SentAt < utc || (m.SentAt == utc && m.Id.CompareTo(bid) < 0))
                : query.Where(m => m.SentAt < utc);
        }

        var rows = await MessageProjection.Rows(db,
                query.OrderByDescending(m => m.SentAt).ThenByDescending(m => m.Id).Take(PageSize))
            .ToListAsync(ct);

        var otherRead = await LastReadAtAsync(conversationId, conversation.OtherOf(me), ct);
        var show = MessageProjection.ShowReceipts(conversation);
        return rows.AsEnumerable().Reverse().Select(r => MessageProjection.ToDto(r, me, show, otherRead)).ToList();
    }

    /// <summary>Öz mesajını 15 dəqiqə ərzində redaktə et.</summary>
    public async Task<MessageDto> EditAsync(Guid conversationId, Guid messageId, EditMessageRequest request, CancellationToken ct)
    {
        var (conversation, message) = await FindMyMessageAsync(conversationId, messageId, ct);
        if (message.IsDeleted) throw new ConflictException("Silinmiş mesajı redaktə etmək olmaz.");
        if (Now - message.SentAt > Message.EditWindow)
            throw new ConflictException($"Mesajı yalnız {Message.EditWindow.TotalMinutes:0} dəqiqə ərzində redaktə etmək olar.");

        message.Edit(Me, request.Body, Now);
        await db.SaveChangesAsync(ct);
        return await NotifyUpdatedAsync(conversation, message, ct);
    }

    /// <summary>Öz mesajını hamı üçün sil (təkrar çağırış da 204 qaytarır).</summary>
    public async Task DeleteMessageAsync(Guid conversationId, Guid messageId, CancellationToken ct)
    {
        var (conversation, message) = await FindMyMessageAsync(conversationId, messageId, ct);
        if (message.IsDeleted) return;
        message.Delete(Me, Now);
        await db.SaveChangesAsync(ct);
        await NotifyUpdatedAsync(conversation, message, ct);
    }

    /// <summary>Başlıq üçün: uyğunluq faizi və ən çox 4 ortaq film.</summary>
    public async Task<ConversationMatchDto> GetMatchAsync(Guid conversationId, CancellationToken ct)
    {
        var me = Me;
        var conversation = await FindVisibleAsync(conversationId, track: false, ct);
        var other = conversation.OtherOf(me);
        var pair = await matching.GetPairAsync(me, other, ct);
        var titles = await matching.GetSharedTitlesAsync(me, [other], MatchTitlesLimit, ct);
        return new ConversationMatchDto(pair.Percent, pair.SharedCount, titles.Select(MatchService.ToTitleRef).ToList());
    }

    public async Task MarkReadAsync(Guid conversationId, CancellationToken ct)
    {
        var me = Me;
        var conversation = await FindVisibleAsync(conversationId, track: false, ct);
        var now = Now;
        await MarkReadCoreAsync(conversationId, me, ct);
        await db.SaveChangesAsync(ct);
        await notifier.CountsChangedAsync(me, ct);
        // "Görüldü" yalnız aktiv söhbətdə: sorğunu oxuduğunu göndərən bilməməlidir
        if (MessageProjection.ShowReceipts(conversation))
            await notifier.MessagesReadAsync(conversation.OtherOf(me), conversationId, now, ct);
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
            OtherId = c.UserLowId == me ? c.UserHighId : c.UserLowId,
            Other = db.Users.Where(u => u.Id == (c.UserLowId == me ? c.UserHighId : c.UserLowId))
                .Select(u => new UserSummaryDto(u.UserName, u.DisplayName, u.AvatarUrl)).First(),
            Last = db.Messages.Where(m => m.ConversationId == c.Id && (!m.IsHidden || m.SenderId == me))
                .OrderByDescending(m => m.SentAt).ThenByDescending(m => m.Id)
                .Select(m => new MessagePreviewDto(m.Body, m.SenderId == me, m.SentAt, m.DeletedAt != null,
                    m.Title == null ? null : m.Title.Name)).FirstOrDefault(),
            MyLastReadAt = db.ConversationReads.Where(r => r.ConversationId == c.Id && r.UserId == me)
                .Select(r => (DateTime?)r.LastReadAt).FirstOrDefault(),
            Unread = db.Messages.Count(m => m.ConversationId == c.Id && m.SenderId != me && !m.IsHidden
                && m.SentAt > (db.ConversationReads.Where(r => r.ConversationId == c.Id && r.UserId == me)
                    .Select(r => (DateTime?)r.LastReadAt).FirstOrDefault() ?? DateTime.MinValue)),
            MineCount = db.Messages.Count(m => m.ConversationId == c.Id && m.SenderId == me),
        }).ToListAsync(ct);

        return rows.Select(r => new ConversationDto(
            r.Id, r.Other, r.Status, r.InitiatorId == me, r.Last, r.LastMessageAt, r.Unread,
            r.Status == ConversationStatus.Request && r.InitiatorId == me
                ? Math.Max(0, Conversation.RequestMessageLimit - r.MineCount) : null,
            OtherOnline: r.Status == ConversationStatus.Active && presence.IsOnline(r.OtherId), r.MyLastReadAt)).ToList();
    }

    private Task<MessageProjection.Row> LoadRowAsync(Guid messageId, CancellationToken ct) =>
        MessageProjection.Rows(db, db.Messages.AsNoTracking().Where(m => m.Id == messageId)).SingleAsync(ct);

    private Task<DateTime?> LastReadAtAsync(Guid conversationId, Guid userId, CancellationToken ct) =>
        db.ConversationReads.AsNoTracking().Where(r => r.ConversationId == conversationId && r.UserId == userId)
            .Select(r => (DateTime?)r.LastReadAt).FirstOrDefaultAsync(ct);

    /// <summary>Mesaj mənim baxışımdan (✓ statusu ilə).</summary>
    private async Task<MessageDto> ToViewerDtoAsync(MessageProjection.Row row, Conversation conversation, CancellationToken ct)
    {
        var me = Me;
        var otherRead = await LastReadAtAsync(conversation.Id, conversation.OtherOf(me), ct);
        return MessageProjection.ToDto(row, me, MessageProjection.ShowReceipts(conversation), otherRead);
    }

    /// <summary>Bu söhbətdəki öz mesajım; başqasınınkı və ya başqa söhbətinki → 404.</summary>
    private async Task<(Conversation, Message)> FindMyMessageAsync(Guid conversationId, Guid messageId, CancellationToken ct)
    {
        var me = Me;
        var conversation = await FindVisibleAsync(conversationId, track: false, ct);
        var message = await db.Messages.FirstOrDefaultAsync(
            m => m.Id == messageId && m.ConversationId == conversationId && m.SenderId == me, ct)
            ?? throw new NotFoundException("Mesaj tapılmadı.");
        return (conversation, message);
    }

    /// <summary>Redaktə/silmədən sonra qarşı tərəfə xəbər (gizli mesaj deyilsə); mənə öz baxışımdan DTO.</summary>
    private async Task<MessageDto> NotifyUpdatedAsync(Conversation conversation, Message message, CancellationToken ct)
    {
        var row = await LoadRowAsync(message.Id, ct);
        var other = conversation.OtherOf(Me);
        if (!message.IsHidden)
            await notifier.MessageUpdatedAsync(other, MessageProjection.ToDto(row, other, false, null), ct);
        return await ToViewerDtoAsync(row, conversation, ct);
    }
}
