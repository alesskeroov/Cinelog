using Cinelog.Application.Abstractions;
using Cinelog.Application.Common;
using Cinelog.Application.Common.Exceptions;
using Cinelog.Application.Features.Moderation;
using Cinelog.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace Cinelog.Application.Features.Comments;

/// <summary>
/// Rəy və siyahı şərhləri. Köhnədən yeniyə, 50-lik səhifələr.
/// Görünməyən hədəf (mətnsiz qeyd, gizli siyahı, blok) — 404. Bloklu istifadəçilərin şərhləri bir-birinə görünmür.
/// Silmək: şərhin müəllifi və ya rəyin/siyahının sahibi (Letterboxd kimi).
/// </summary>
public sealed class CommentService(IAppDbContext db, ICurrentUser currentUser, TimeProvider time)
{
    private const int PageSize = 50;
    private const string ReviewNotFound = "Rəy tapılmadı.";
    private const string ListNotFound = "Siyahı tapılmadı.";
    private const string CommentNotFound = "Şərh tapılmadı.";

    private DateTime Now => time.GetUtcNow().UtcDateTime;

    // ---- Rəy ----

    public async Task<PagedResult<CommentDto>> GetReviewCommentsAsync(Guid logId, int page, CancellationToken ct)
    {
        var ownerId = await ReviewOwnerAsync(logId, ct);
        var viewer = currentUser.Id;
        var query = db.ReviewComments.AsNoTracking().Where(c => c.LogEntryId == logId)
            .Where(c => viewer == null || !db.Blocks.Any(b =>
                (b.BlockerId == viewer && b.BlockedId == c.AuthorId) || (b.BlockerId == c.AuthorId && b.BlockedId == viewer)))
            .OrderBy(c => c.CreatedAt).ThenBy(c => c.Id)
            .Select(c => new CommentDto(c.Id, new UserSummaryDto(c.Author.UserName, c.Author.DisplayName, c.Author.AvatarUrl),
                c.Body, c.CreatedAt, viewer != null && (c.AuthorId == viewer || ownerId == viewer)));
        return await PageAsync(query, page, ct);
    }

    public async Task<CommentDto> AddReviewCommentAsync(Guid logId, CreateCommentRequest request, CancellationToken ct)
    {
        var me = currentUser.RequiredId;
        await ReviewOwnerAsync(logId, ct);
        var comment = ReviewComment.Create(logId, me, request.Body, Now);   // səhv mətn → DomainException → 400
        db.ReviewComments.Add(comment);
        await db.SaveChangesAsync(ct);
        return await ToDtoAsync(comment.Id, comment.Body, comment.CreatedAt, ct);
    }

    public async Task DeleteReviewCommentAsync(Guid logId, Guid commentId, CancellationToken ct)
    {
        var me = currentUser.RequiredId;
        var deleted = await db.ReviewComments
            .Where(c => c.Id == commentId && c.LogEntryId == logId && (c.AuthorId == me || c.LogEntry.UserId == me))
            .ExecuteDeleteAsync(ct);
        if (deleted == 0) throw new NotFoundException(CommentNotFound);
    }

    // ---- Siyahı ----

    public async Task<PagedResult<CommentDto>> GetListCommentsAsync(Guid listId, int page, CancellationToken ct)
    {
        var ownerId = await ListOwnerAsync(listId, ct);
        var viewer = currentUser.Id;
        var query = db.ListComments.AsNoTracking().Where(c => c.ListId == listId)
            .Where(c => viewer == null || !db.Blocks.Any(b =>
                (b.BlockerId == viewer && b.BlockedId == c.AuthorId) || (b.BlockerId == c.AuthorId && b.BlockedId == viewer)))
            .OrderBy(c => c.CreatedAt).ThenBy(c => c.Id)
            .Select(c => new CommentDto(c.Id, new UserSummaryDto(c.Author.UserName, c.Author.DisplayName, c.Author.AvatarUrl),
                c.Body, c.CreatedAt, viewer != null && (c.AuthorId == viewer || ownerId == viewer)));
        return await PageAsync(query, page, ct);
    }

    public async Task<CommentDto> AddListCommentAsync(Guid listId, CreateCommentRequest request, CancellationToken ct)
    {
        var me = currentUser.RequiredId;
        await ListOwnerAsync(listId, ct);
        var comment = ListComment.Create(listId, me, request.Body, Now);
        db.ListComments.Add(comment);
        await db.SaveChangesAsync(ct);
        return await ToDtoAsync(comment.Id, comment.Body, comment.CreatedAt, ct);
    }

    public async Task DeleteListCommentAsync(Guid listId, Guid commentId, CancellationToken ct)
    {
        var me = currentUser.RequiredId;
        var deleted = await db.ListComments
            .Where(c => c.Id == commentId && c.ListId == listId && (c.AuthorId == me || c.List.OwnerId == me))
            .ExecuteDeleteAsync(ct);
        if (deleted == 0) throw new NotFoundException(CommentNotFound);
    }

    // ---- Köməkçilər ----

    /// <summary>Rəyin müəllifi; rəy görünmürsə (yoxdur, mətnsizdir, blok) — 404.</summary>
    private async Task<Guid> ReviewOwnerAsync(Guid logId, CancellationToken ct)
    {
        var ownerId = await db.LogEntries.Where(l => l.Id == logId && l.Review != null)
            .Select(l => (Guid?)l.UserId).FirstOrDefaultAsync(ct) ?? throw new NotFoundException(ReviewNotFound);
        if (currentUser.Id is { } me && me != ownerId && await db.IsBlockedAsync(me, ownerId, ct))
            throw new NotFoundException(ReviewNotFound);
        return ownerId;
    }

    /// <summary>Siyahının sahibi; gizli siyahı (başqasına), blok və ya yoxdursa — 404.</summary>
    private async Task<Guid> ListOwnerAsync(Guid listId, CancellationToken ct)
    {
        var me = currentUser.Id;
        var list = await db.UserLists.Where(l => l.Id == listId)
            .Select(l => new { l.OwnerId, l.IsPublic }).FirstOrDefaultAsync(ct);
        if (list is null || (!list.IsPublic && list.OwnerId != me)) throw new NotFoundException(ListNotFound);
        if (me is { } m && m != list.OwnerId && await db.IsBlockedAsync(m, list.OwnerId, ct))
            throw new NotFoundException(ListNotFound);
        return list.OwnerId;
    }

    private async Task<CommentDto> ToDtoAsync(Guid id, string body, DateTime createdAt, CancellationToken ct)
    {
        var me = currentUser.RequiredId;
        var user = await db.Users.Where(u => u.Id == me)
            .Select(u => new UserSummaryDto(u.UserName, u.DisplayName, u.AvatarUrl)).FirstAsync(ct);
        return new CommentDto(id, user, body, createdAt, CanDelete: true);
    }

    private static async Task<PagedResult<CommentDto>> PageAsync(IQueryable<CommentDto> query, int page, CancellationToken ct)
    {
        page = Math.Max(1, page);
        var rows = await query.Skip((page - 1) * PageSize).Take(PageSize + 1).ToListAsync(ct);
        return new PagedResult<CommentDto>(rows.Take(PageSize).ToList(), page, rows.Count > PageSize);
    }
}
