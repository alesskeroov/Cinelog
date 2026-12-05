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
}
