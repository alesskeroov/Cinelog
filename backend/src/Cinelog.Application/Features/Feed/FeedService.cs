using Cinelog.Application.Abstractions;
using Cinelog.Application.Common;
using Cinelog.Application.Common.Exceptions;
using Cinelog.Application.Features.Moderation;
using Microsoft.EntityFrameworkCore;

namespace Cinelog.Application.Features.Feed;

/// <summary>Lentdəki element: izlədiyin birinin qeydi (reytinq və/və ya rəy).</summary>
public sealed record FeedItemDto(
    Guid LogId, UserSummaryDto User, TitleRefDto Title, decimal? Rating, string? Review,
    bool ContainsSpoilers, bool IsRewatch, DateTime CreatedAt, int LikeCount, bool LikedByMe);

/// <summary>Ana səhifə lenti: izlədiyin insanların son qeydləri (bloklu olanlar istisna).</summary>
public sealed class FeedService(IAppDbContext db, ICurrentUser currentUser)
{
    private const int PageSize = 20;

    public async Task<PagedResult<FeedItemDto>> GetAsync(int page, CancellationToken ct)
    {
        page = Math.Max(1, page);
        var me = currentUser.RequiredId;

        var rows = await db.LogEntries.AsNoTracking()
            .Where(l => db.Follows.Any(f => f.FollowerId == me && f.FolloweeId == l.UserId))
            .Where(l => !db.Blocks.Any(b => (b.BlockerId == me && b.BlockedId == l.UserId) || (b.BlockerId == l.UserId && b.BlockedId == me)))
            .OrderByDescending(l => l.CreatedAt).ThenByDescending(l => l.Id)
            .Skip((page - 1) * PageSize).Take(PageSize + 1)
            .Select(l => new FeedItemDto(
                l.Id,
                new UserSummaryDto(l.User.UserName, l.User.DisplayName, l.User.AvatarUrl),
                new TitleRefDto(l.Title.Id, l.Title.TmdbId, l.Title.MediaType, l.Title.Name, l.Title.PosterPath, l.Title.ReleaseYear),
                l.Rating, l.Review, l.ContainsSpoilers, l.IsRewatch, l.CreatedAt,
                db.ReviewLikes.Count(x => x.LogEntryId == l.Id),
                db.ReviewLikes.Any(x => x.LogEntryId == l.Id && x.UserId == me)))
            .ToListAsync(ct);

        return new PagedResult<FeedItemDto>(rows.Take(PageSize).ToList(), page, rows.Count > PageSize);
    }

    /// <summary>
    /// Profilin "Fəaliyyət" tabı: istifadəçinin öz qeydləri + izlədiyi insanların qeydləri, ən təzəsi yuxarıda.
    /// Baxan şəxslə bloklu olanlar görünmür; daxil olmamış da baxa bilər.
    /// </summary>
    public async Task<PagedResult<FeedItemDto>> GetUserActivityAsync(string userName, int page, CancellationToken ct)
    {
        page = Math.Max(1, page);
        var user = await db.Users.AsNoTracking().FirstOrDefaultAsync(u => u.UserName == userName, ct)
            ?? throw new NotFoundException("İstifadəçi tapılmadı.");
        var viewer = currentUser.Id;
        if (viewer is { } v && v != user.Id && await db.IsBlockedAsync(v, user.Id, ct))
            throw new NotFoundException("İstifadəçi tapılmadı.");

        var owner = user.Id;
        var query = db.LogEntries.AsNoTracking()
            .Where(l => l.UserId == owner || db.Follows.Any(f => f.FollowerId == owner && f.FolloweeId == l.UserId))
            // Profil sahibi ilə bloklu olanlar onun "dost" lentinə düşmür
            .Where(l => !db.Blocks.Any(b => (b.BlockerId == owner && b.BlockedId == l.UserId) || (b.BlockerId == l.UserId && b.BlockedId == owner)));
        if (viewer is { } me)
            query = query.Where(l => !db.Blocks.Any(b => (b.BlockerId == me && b.BlockedId == l.UserId) || (b.BlockerId == l.UserId && b.BlockedId == me)));

        var rows = await query
            .OrderByDescending(l => l.CreatedAt).ThenByDescending(l => l.Id)
            .Skip((page - 1) * PageSize).Take(PageSize + 1)
            .Select(l => new FeedItemDto(
                l.Id,
                new UserSummaryDto(l.User.UserName, l.User.DisplayName, l.User.AvatarUrl),
                new TitleRefDto(l.Title.Id, l.Title.TmdbId, l.Title.MediaType, l.Title.Name, l.Title.PosterPath, l.Title.ReleaseYear),
                l.Rating, l.Review, l.ContainsSpoilers, l.IsRewatch, l.CreatedAt,
                db.ReviewLikes.Count(x => x.LogEntryId == l.Id),
                viewer != null && db.ReviewLikes.Any(x => x.LogEntryId == l.Id && x.UserId == viewer)))
            .ToListAsync(ct);

        return new PagedResult<FeedItemDto>(rows.Take(PageSize).ToList(), page, rows.Count > PageSize);
    }
}
