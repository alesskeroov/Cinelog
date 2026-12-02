using Cinelog.Application.Abstractions;
using Cinelog.Application.Common;
using Cinelog.Application.Common.Exceptions;
using Cinelog.Application.Features.Moderation;
using Cinelog.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace Cinelog.Application.Features.Watchlist;

/// <summary>
/// "İzləyəcəyəm" siyahısı. Hamıya açıqdır (Letterboxd kimi), blok istisnadır.
/// Əlavə/çıxar idempotentdir: təkrar klik xəta vermir. Film qeyd olunanda LogService onu buradan çıxarır.
/// </summary>
public sealed class WatchlistService(IAppDbContext db, ICurrentUser currentUser, TimeProvider time)
{
    private const int PageSize = 30;

    public async Task<PagedResult<WatchlistEntryDto>> GetUserWatchlistAsync(string userName, int page, CancellationToken ct)
    {
        page = Math.Max(1, page);
        var userId = await db.Users.Where(u => u.UserName == userName).Select(u => (Guid?)u.Id).FirstOrDefaultAsync(ct)
            ?? throw new NotFoundException("İstifadəçi tapılmadı.");
        if (currentUser.Id is { } me && me != userId && await db.IsBlockedAsync(me, userId, ct))
            throw new NotFoundException("İstifadəçi tapılmadı.");

        var rows = await db.WatchlistItems.AsNoTracking()
            .Where(w => w.UserId == userId)
            .OrderByDescending(w => w.AddedAt).ThenByDescending(w => w.TitleId)
            .Skip((page - 1) * PageSize).Take(PageSize + 1)
            .Select(w => new WatchlistEntryDto(
                new TitleRefDto(w.Title.Id, w.Title.TmdbId, w.Title.MediaType, w.Title.Name, w.Title.PosterPath, w.Title.ReleaseYear),
                w.AddedAt))
            .ToListAsync(ct);
        return new PagedResult<WatchlistEntryDto>(rows.Take(PageSize).ToList(), page, rows.Count > PageSize);
    }

    public async Task<WatchlistStatusDto> GetStatusAsync(Guid titleId, CancellationToken ct)
    {
        var me = currentUser.RequiredId;
        return new WatchlistStatusDto(await db.WatchlistItems.AnyAsync(w => w.UserId == me && w.TitleId == titleId, ct));
    }

    public async Task AddAsync(Guid titleId, CancellationToken ct)
    {
        var me = currentUser.RequiredId;
        if (!await db.Titles.AnyAsync(t => t.Id == titleId, ct))
            throw new NotFoundException("Başlıq tapılmadı.");
        if (await db.WatchlistItems.AnyAsync(w => w.UserId == me && w.TitleId == titleId, ct)) return;

        db.WatchlistItems.Add(WatchlistItem.Create(me, titleId, time.GetUtcNow().UtcDateTime));
        try { await db.SaveChangesAsync(ct); }
        catch (DbUpdateException)
        {
            // İki sorğu eyni anda gəldi, ikincisi açar konfliktinə düşdü — film artıq siyahıdadırsa, nəticə eynidir
            if (!await db.WatchlistItems.AsNoTracking().AnyAsync(w => w.UserId == me && w.TitleId == titleId, ct)) throw;
        }
    }

    public async Task RemoveAsync(Guid titleId, CancellationToken ct)
    {
        var me = currentUser.RequiredId;
        await db.WatchlistItems.Where(w => w.UserId == me && w.TitleId == titleId).ExecuteDeleteAsync(ct);
    }
}
