using Cinelog.Application.Abstractions;
using Cinelog.Application.Common;
using Cinelog.Domain.Enums;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;

namespace Cinelog.Application.Features.Matching;

public sealed class MatchService(IAppDbContext db, IMatchingQueries queries, ICurrentUser currentUser, IMemoryCache cache)
{
    private const int PageSize = 20;
    private const int CachedTop = 200;
    private const int PostersPerCard = 3;
    private static readonly TimeSpan CacheDuration = TimeSpan.FromMinutes(5);

    public async Task<PagedResult<MatchDto>> GetMatchesAsync(int page, CancellationToken ct)
    {
        page = Math.Max(1, page);
        var me = currentUser.RequiredId;

        var all = await GetCachedMatchesAsync(me, ct);

        var rows = all.Skip((page - 1) * PageSize).Take(PageSize).ToList();
        var ids = rows.Select(r => r.UserId).ToList();

        var users = await db.Users.AsNoTracking()
            .Where(u => ids.Contains(u.Id))
            .ToDictionaryAsync(u => u.Id, u => new UserSummaryDto(u.UserName, u.DisplayName, u.AvatarUrl), ct);
        var shared = (await queries.GetSharedTitlesAsync(me, ids, PostersPerCard, ct)).ToLookup(s => s.OtherUserId);
        var stats = await PersonStats.LoadAsync(db, ids, ct);

        var items = rows
            .Where(r => users.ContainsKey(r.UserId))
            .Select(r =>
            {
                var s = stats.GetValueOrDefault(r.UserId);
                return new MatchDto(users[r.UserId], r.Percent, r.SharedCount, shared[r.UserId].Select(ToTitleRef).ToList(),
                    s?.Bio, s?.RatedCount ?? 0, s?.Followers ?? 0, s?.Look, s?.Favorites);
            })
            .ToList();

        return new PagedResult<MatchDto>(items, page, all.Count > page * PageSize);
    }

    /// <summary>Ən uyğun istifadəçilər (ən yaxşısı birinci). Ağır SQL 5 dəqiqədə bir dəfə; öz reytinqin dəyişəndə LogService açarı silir.</summary>
    public async Task<IReadOnlyList<MatchRow>> GetCachedMatchesAsync(Guid me, CancellationToken ct) =>
        await cache.GetOrCreateAsync(MatchCacheKeys.For(me), async entry =>
        {
            entry.AbsoluteExpirationRelativeToNow = CacheDuration;
            return await queries.FindMatchesAsync(me, MatchingRules.MinSharedTitles, CachedTop, ct);
        }) ?? [];

    internal static TitleRefDto ToTitleRef(SharedTitleRow s) =>
        new(s.TitleId, s.TmdbId, Enum.Parse<MediaType>(s.MediaType), s.Name, s.PosterPath, s.ReleaseYear);
}
