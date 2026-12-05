using Cinelog.Application.Abstractions;
using Cinelog.Application.Common;
using Cinelog.Application.Common.Exceptions;
using Cinelog.Application.Features.Moderation;
using Microsoft.EntityFrameworkCore;

namespace Cinelog.Application.Features.Reviews;

/// <summary>Tək rəy (Letterboxd-dakı rəy səhifəsi). Rəy = mətni olan qeyd; mətnsiz qeyd və blok → 404.</summary>
public sealed class ReviewService(IAppDbContext db, ICurrentUser currentUser)
{
    private const string NotFound = "Rəy tapılmadı.";

    public async Task<ReviewDetailsDto> GetAsync(Guid logId, CancellationToken ct)
    {
        var viewer = currentUser.Id;
        var review = await db.LogEntries.AsNoTracking()
            .Where(l => l.Id == logId && l.Review != null)
            .Select(l => new
            {
                AuthorId = l.UserId,
                Dto = new ReviewDetailsDto(
                    l.Id, new UserSummaryDto(l.User.UserName, l.User.DisplayName, l.User.AvatarUrl),
                    new TitleRefDto(l.Title.Id, l.Title.TmdbId, l.Title.MediaType, l.Title.Name, l.Title.PosterPath,
                        l.Title.ReleaseYear, l.Title.BackdropPath),
                    l.Rating, l.Review!, l.ContainsSpoilers, l.IsRewatch, l.WatchedOn, l.CreatedAt, l.UpdatedAt,
                    db.ReviewLikes.Count(x => x.LogEntryId == l.Id),
                    viewer != null && db.ReviewLikes.Any(x => x.LogEntryId == l.Id && x.UserId == viewer),
                    viewer != null && l.UserId == viewer),
            })
            .FirstOrDefaultAsync(ct) ?? throw new NotFoundException(NotFound);

        if (viewer is { } me && me != review.AuthorId && await db.IsBlockedAsync(me, review.AuthorId, ct))
            throw new NotFoundException(NotFound);
        return review.Dto;
    }

    private const int PopularPageSize = 20;

    /// <summary>
    /// Saytın populyar rəyləri: son <paramref name="days"/> gündə yazılanlar, ən çox bəyənilən yuxarıda (bərabərdə yenisi).
    /// days = null — bütün zamanlar.
    /// </summary>
    public async Task<PagedResult<PopularReviewDto>> GetPopularAsync(int page, int? days, DateTime now, CancellationToken ct)
    {
        page = Math.Max(1, page);
        var viewer = currentUser.Id;
        var query = db.LogEntries.AsNoTracking()
            .Where(l => l.Review != null)
            .Where(l => viewer == null || !db.Blocks.Any(b =>
                (b.BlockerId == viewer && b.BlockedId == l.UserId) || (b.BlockerId == l.UserId && b.BlockedId == viewer)));
        if (days is > 0)
        {
            var since = now.AddDays(-days.Value);
            query = query.Where(l => l.CreatedAt >= since);
        }

        var rows = await query
            .OrderByDescending(l => db.ReviewLikes.Count(x => x.LogEntryId == l.Id)).ThenByDescending(l => l.CreatedAt).ThenByDescending(l => l.Id)
            .Skip((page - 1) * PopularPageSize).Take(PopularPageSize + 1)
            .Select(l => new PopularReviewDto(
                l.Id, new UserSummaryDto(l.User.UserName, l.User.DisplayName, l.User.AvatarUrl),
                new TitleRefDto(l.Title.Id, l.Title.TmdbId, l.Title.MediaType, l.Title.Name, l.Title.PosterPath, l.Title.ReleaseYear),
                l.Rating, l.Review!, l.ContainsSpoilers, l.CreatedAt,
                db.ReviewLikes.Count(x => x.LogEntryId == l.Id),
                viewer != null && db.ReviewLikes.Any(x => x.LogEntryId == l.Id && x.UserId == viewer)))
            .ToListAsync(ct);
        return new PagedResult<PopularReviewDto>(rows.Take(PopularPageSize).ToList(), page, rows.Count > PopularPageSize);
    }
}
