using Cinelog.Application.Abstractions;
using Cinelog.Application.Common;
using Cinelog.Application.Common.Exceptions;
using Cinelog.Application.Features.Moderation;
using Cinelog.Domain.Common;
using Cinelog.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace Cinelog.Application.Features.Likes;

/// <summary>
/// Bəyənmələr (❤️): film, rəy, siyahı. Bəyən/geri al idempotentdir — təkrar klik xəta vermir.
/// Öz rəyini/siyahını bəyənmək olmaz (400). Görünməyən hədəf (gizli siyahı, blok, mətnsiz qeyd) — 404.
/// </summary>
public sealed class LikeService(IAppDbContext db, ICurrentUser currentUser, TimeProvider time)
{
    private const int PageSize = 30;

    private DateTime Now => time.GetUtcNow().UtcDateTime;

    // ---- Film ----

    public async Task<LikeStatusDto> GetTitleStatusAsync(Guid titleId, CancellationToken ct)
    {
        var me = currentUser.RequiredId;
        return new LikeStatusDto(await db.TitleLikes.AnyAsync(l => l.UserId == me && l.TitleId == titleId, ct));
    }

    public async Task LikeTitleAsync(Guid titleId, CancellationToken ct)
    {
        var me = currentUser.RequiredId;
        if (!await db.Titles.AnyAsync(t => t.Id == titleId, ct))
            throw new NotFoundException("Başlıq tapılmadı.");

        await AddOnceAsync(
            db.TitleLikes.Where(l => l.UserId == me && l.TitleId == titleId),
            () => db.TitleLikes.Add(TitleLike.Create(me, titleId, Now)), ct);
    }

    public Task UnlikeTitleAsync(Guid titleId, CancellationToken ct)
    {
        var me = currentUser.RequiredId;
        return db.TitleLikes.Where(l => l.UserId == me && l.TitleId == titleId).ExecuteDeleteAsync(ct);
    }

    // ---- Rəy ----

    public async Task LikeReviewAsync(Guid logId, CancellationToken ct)
    {
        var me = currentUser.RequiredId;
        // Rəy = mətni olan qeyd. Mətnsiz qeyd (yalnız ulduz) rəy sayılmır.
        var authorId = await db.LogEntries.Where(l => l.Id == logId && l.Review != null)
            .Select(l => (Guid?)l.UserId).FirstOrDefaultAsync(ct)
            ?? throw new NotFoundException("Rəy tapılmadı.");
        await EnsureCanLikeAsync(me, authorId, "Öz rəyini bəyənə bilməzsən.", "Rəy tapılmadı.", ct);

        await AddOnceAsync(
            db.ReviewLikes.Where(l => l.UserId == me && l.LogEntryId == logId),
            () => db.ReviewLikes.Add(ReviewLike.Create(me, logId, Now)), ct);
    }

    public Task UnlikeReviewAsync(Guid logId, CancellationToken ct)
    {
        var me = currentUser.RequiredId;
        return db.ReviewLikes.Where(l => l.UserId == me && l.LogEntryId == logId).ExecuteDeleteAsync(ct);
    }

    // ---- Siyahı ----

    public async Task LikeListAsync(Guid listId, CancellationToken ct)
    {
        var me = currentUser.RequiredId;
        var list = await db.UserLists.Where(l => l.Id == listId)
            .Select(l => new { l.OwnerId, l.IsPublic }).FirstOrDefaultAsync(ct);
        // Gizli siyahını yalnız sahibi görür, sahibi də onu bəyənə bilməz — başqası üçün o yoxdur
        if (list is null || (!list.IsPublic && list.OwnerId != me))
            throw new NotFoundException("Siyahı tapılmadı.");
        await EnsureCanLikeAsync(me, list.OwnerId, "Öz siyahını bəyənə bilməzsən.", "Siyahı tapılmadı.", ct);

        await AddOnceAsync(
            db.ListLikes.Where(l => l.UserId == me && l.ListId == listId),
            () => db.ListLikes.Add(ListLike.Create(me, listId, Now)), ct);
    }

    public Task UnlikeListAsync(Guid listId, CancellationToken ct)
    {
        var me = currentUser.RequiredId;
        return db.ListLikes.Where(l => l.UserId == me && l.ListId == listId).ExecuteDeleteAsync(ct);
    }

    // ---- Profil: bəyənilən filmlər ----

    public async Task<PagedResult<LikedTitleDto>> GetUserLikedTitlesAsync(string userName, int page, CancellationToken ct)
    {
        page = Math.Max(1, page);
        var userId = await db.Users.Where(u => u.UserName == userName).Select(u => (Guid?)u.Id).FirstOrDefaultAsync(ct)
            ?? throw new NotFoundException("İstifadəçi tapılmadı.");
        if (currentUser.Id is { } me && me != userId && await db.IsBlockedAsync(me, userId, ct))
            throw new NotFoundException("İstifadəçi tapılmadı.");

        var rows = await db.TitleLikes.AsNoTracking()
            .Where(l => l.UserId == userId)
            .OrderByDescending(l => l.CreatedAt).ThenByDescending(l => l.TitleId)
            .Skip((page - 1) * PageSize).Take(PageSize + 1)
            .Select(l => new LikedTitleDto(
                new TitleRefDto(l.Title.Id, l.Title.TmdbId, l.Title.MediaType, l.Title.Name, l.Title.PosterPath, l.Title.ReleaseYear),
                l.CreatedAt))
            .ToListAsync(ct);
        return new PagedResult<LikedTitleDto>(rows.Take(PageSize).ToList(), page, rows.Count > PageSize);
    }

    // ---- Köməkçilər ----

    private async Task EnsureCanLikeAsync(Guid me, Guid authorId, string ownMessage, string notFoundMessage, CancellationToken ct)
    {
        if (authorId == me) throw new DomainException(ownMessage);
        if (await db.IsBlockedAsync(me, authorId, ct)) throw new NotFoundException(notFoundMessage);
    }

    /// <summary>
    /// Yoxdursa əlavə edir. İki sorğu eyni anda gəlsə, ikincisi açar konfliktinə düşür —
    /// bəyənmə artıq varsa nəticə eynidir, xəta vermirik (watchlist-dəki kimi).
    /// </summary>
    private async Task AddOnceAsync<T>(IQueryable<T> existing, Action add, CancellationToken ct) where T : class
    {
        if (await existing.AnyAsync(ct)) return;
        add();
        try { await db.SaveChangesAsync(ct); }
        catch (DbUpdateException)
        {
            if (!await existing.AsNoTracking().AnyAsync(ct)) throw;
        }
    }
}
