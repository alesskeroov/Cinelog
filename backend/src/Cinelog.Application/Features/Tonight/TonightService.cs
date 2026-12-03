using Cinelog.Application.Abstractions;
using Cinelog.Application.Features.Matching;
using Cinelog.Application.Features.Titles;
using Cinelog.Domain.Entities;
using Cinelog.Domain.Enums;
using FluentValidation;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;

namespace Cinelog.Application.Features.Tonight;

/// <summary>
/// "Bu gün nə izləyim?" çarxının namizədləri. Pillələr ardıcıl yoxlanır, filtrə uyğun ən azı
/// <see cref="TonightRules.MinItems"/> film tapan ilk pillə qaytarılır. Qalibi brauzer seçir.
/// </summary>
public sealed class TonightService(
    IAppDbContext db, ICurrentUser currentUser, IValidator<TonightRequest> validator, MatchService matches,
    TitleService titles, ILogger<TonightService> logger)
{
    public async Task<TonightDto> GetAsync(TonightRequest request, CancellationToken ct)
    {
        await validator.ValidateAndThrowAsync(request, ct);
        var me = currentUser.RequiredId;

        // Pillələr ardıcıl birləşdirilir, çarx 12-yə qədər dolsun. Təkrarlar çıxarılır (watchlist-dəki film uyğun insanlardan da gələ bilər).
        var items = await FromWatchlistAsync(me, request, ct);
        var lead = items.Count >= TonightRules.MinItems ? TonightSources.Watchlist : null;

        if (items.Count < TonightRules.MaxItems)
        {
            var seen = items.Select(i => i.TitleId).ToHashSet();
            var loved = (await FromMatchesAsync(me, request, ct))
                .Where(c => !seen.Contains(c.TitleId)).Take(TonightRules.MaxItems - items.Count).ToList();
            if (loved.Count > 0) { lead ??= TonightSources.Matches; items.AddRange(loved); }
        }

        if (items.Count < TonightRules.MaxItems)
        {
            var seen = items.Where(i => i.TmdbId != null).Select(i => (i.MediaType, i.TmdbId)).ToHashSet();
            var popular = (await FromPopularAsync(me, request, ct))
                .Where(c => !seen.Contains((c.MediaType, c.TmdbId))).Take(TonightRules.MaxItems - items.Count).ToList();
            if (popular.Count > 0) { lead ??= TonightSources.Popular; items.AddRange(popular); }
        }

        // Cavabın Source-u frontend-in zolağı üçündür: watchlist əsasdırsa zolaq yoxdur, əks halda ilk ehtiyat pillə
        return items.Count >= TonightRules.MinItems && lead is not null
            ? new TonightDto(lead, items)
            : new TonightDto(TonightSources.None, items);
    }

    /// <summary>Pillə 1: öz watchlist-im, təsadüfi sıra ilə.</summary>
    private async Task<List<TonightCandidateDto>> FromWatchlistAsync(Guid me, TonightRequest request, CancellationToken ct)
    {
        var titles = db.WatchlistItems.AsNoTracking().Where(w => w.UserId == me).Select(w => w.Title);
        return await ApplyFilters(titles, request)
            .OrderBy(_ => EF.Functions.Random())
            .Take(TonightRules.MaxItems)
            .Select(t => new TonightCandidateDto(t.Id, t.TmdbId, t.MediaType, t.IsAnime, t.Name,
                t.ReleaseYear, t.PosterPath, t.GenreIds, TonightSources.Watchlist, null, null))
            .ToListAsync(ct);
    }

    /// <summary>
    /// Pillə 2: ən uyğun istifadəçilərin (bloklananlar xaric) 4★+ verdiyi, mənim qeyd etmədiyim filmlər.
    /// Ən çox bəyəniləndən başlayaraq ilk 30-dan təsadüfi 12 — hər dəfə eyni çarx çıxmasın.
    /// </summary>
    private async Task<List<TonightCandidateDto>> FromMatchesAsync(Guid me, TonightRequest request, CancellationToken ct)
    {
        var all = await matches.GetCachedMatchesAsync(me, ct);
        if (all.Count == 0) return [];

        var ids = all.Select(m => m.UserId).ToList();
        var blocked = await db.Blocks.AsNoTracking()
            .Where(b => (b.BlockerId == me && ids.Contains(b.BlockedId)) || (b.BlockedId == me && ids.Contains(b.BlockerId)))
            .Select(b => b.BlockerId == me ? b.BlockedId : b.BlockerId)
            .ToListAsync(ct);
        var percents = all.Where(m => !blocked.Contains(m.UserId)).Take(TonightRules.MatchUsers)
            .ToDictionary(m => m.UserId, m => m.Percent);
        if (percents.Count == 0) return [];

        var users = percents.Keys.ToList();
        var myTitles = db.LogEntries.Where(l => l.UserId == me).Select(l => l.TitleId);
        // SQL-də yalnız (film, istifadəçi) cütləri: 20 nəfərin 4★-ları — yaddaşda qruplaşdırmaq üçün kiçikdir
        var pairs = await (
                from l in db.LogEntries.AsNoTracking()
                join t in ApplyFilters(db.Titles.AsNoTracking(), request) on l.TitleId equals t.Id
                where users.Contains(l.UserId) && l.Rating >= TonightRules.LikedRating && !myTitles.Contains(l.TitleId)
                select new { l.TitleId, l.UserId })
            .Distinct()
            .ToListAsync(ct);

        var ranked = pairs
            .GroupBy(p => p.TitleId)
            .Select(g => (TitleId: g.Key, Count: g.Count(), Percent: g.Max(p => percents[p.UserId])))
            .OrderByDescending(x => x.Count).ThenByDescending(x => x.Percent)
            .Take(TonightRules.MatchPool)
            .ToArray();
        Random.Shared.Shuffle(ranked);
        var picked = ranked.Take(TonightRules.MaxItems).ToList();

        var pickedIds = picked.Select(p => p.TitleId).ToList();
        var titles = await db.Titles.AsNoTracking().Where(t => pickedIds.Contains(t.Id)).ToDictionaryAsync(t => t.Id, ct);
        return picked.Where(p => titles.ContainsKey(p.TitleId)).Select(p =>
        {
            var t = titles[p.TitleId];
            return new TonightCandidateDto(t.Id, t.TmdbId, t.MediaType, t.IsAnime, t.Name,
                t.ReleaseYear, t.PosterPath, t.GenreIds, TonightSources.Matches, p.Percent, p.Count);
        }).ToList();
    }

    /// <summary>
    /// Pillə 3: TMDB populyar (Kəşf et-dəki kimi, 1 saat keşli). Filmlər bazada olmaya bilər — TitleId boşdur.
    /// TMDB anime növünü bilmir: anime = serial + Animation janrı (16), istifadəçinin janrı nəzərə alınmır.
    /// </summary>
    private async Task<List<TonightCandidateDto>> FromPopularAsync(Guid me, TonightRequest r, CancellationToken ct)
    {
        var (mediaType, genre) = r.Type switch
        {
            TonightType.Tv => (MediaType.TvShow, r.Genre),
            TonightType.Anime => (MediaType.TvShow, (int?)AnimationGenreId),
            _ => (MediaType.Movie, r.Genre),
        };

        IReadOnlyList<TitleSummaryDto> page;
        try
        {
            page = (await titles.DiscoverAsync(new DiscoverTitlesRequest(
                mediaType, genre, Year: null, r.Decade, MinRating: null, TmdbDiscoverSort.Popular, Page: 1), ct)).Items;
        }
        catch (TmdbUnavailableException ex)
        {
            // Son pillədir: TMDB çökübsə, səhifə 500 yox, "film tapılmadı" göstərsin
            logger.LogWarning(ex, "Tonight: TMDB populyar siyahısı alınmadı");
            return [];
        }

        var logged = await db.LogEntries.AsNoTracking()
            .Where(l => l.UserId == me && l.Title.MediaType == mediaType && l.Title.TmdbId != null)
            .Select(l => l.Title.TmdbId!.Value)
            .ToListAsync(ct);

        var fresh = page.Where(t => !logged.Contains(t.TmdbId)).ToArray();
        Random.Shared.Shuffle(fresh);
        return fresh.Take(TonightRules.MaxItems)
            .Select(t => new TonightCandidateDto(null, t.TmdbId, t.MediaType, r.Type == TonightType.Anime, t.Name,
                t.ReleaseYear, t.PosterPath, [], TonightSources.Popular))
            .ToList();
    }

    private const int AnimationGenreId = 16;

    /// <summary>
    /// TMDB-də film və serial janr id-ləri fərqlidir (məs. "Döyüş" 28, serialda "Döyüş və macəra" 10759).
    /// "Hamısı" və "Anime" həm film, həm serial qaytardığı üçün seçilmiş janrın qarşılığı da axtarılır.
    /// </summary>
    private static readonly Dictionary<int, int[]> GenreEquivalents = new()
    {
        [28] = [10759], [12] = [10759], [10759] = [28, 12],
        [878] = [10765], [14] = [10765], [10765] = [878, 14],
        [10752] = [10768], [10768] = [10752],
    };

    private static int[] EquivalentGenres(int genre) =>
        [genre, .. GenreEquivalents.GetValueOrDefault(genre, [])];

    /// <summary>Bazadakı başlıqlara növ/janr/onillik filtri (pillə 1 və 2 eyni qaydanı işlədir).</summary>
    private static IQueryable<Title> ApplyFilters(IQueryable<Title> query, TonightRequest r)
    {
        query = r.Type switch
        {
            TonightType.Movie => query.Where(t => t.MediaType == MediaType.Movie && !t.IsAnime),
            TonightType.Tv => query.Where(t => t.MediaType == MediaType.TvShow && !t.IsAnime),
            TonightType.Anime => query.Where(t => t.IsAnime),
            _ => query,
        };
        if (r.Genre is { } genre)
        {
            var ids = EquivalentGenres(genre);
            query = query.Where(t => t.GenreIds.Any(g => ids.Contains(g)));
        }
        if (r.Decade is { } decade) query = query.Where(t => t.ReleaseYear >= decade && t.ReleaseYear < decade + 10);
        return query;
    }
}
