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
/// Reytinq filtri: Cinelog ortalaması SQL-də süzülür; IMDb reytinqi bazada saxlanmır — namizədlər
/// TMDB + OMDb ilə (24 saat keşli) yoxlanır, bir sorğuda ən çox <see cref="TonightRules.ImdbLookups"/> film.
/// </summary>
public sealed class TonightService(
    IAppDbContext db, ICurrentUser currentUser, IValidator<TonightRequest> validator, MatchService matches,
    TitleService titles, ILogger<TonightService> logger)
{
    public async Task<TonightDto> GetAsync(TonightRequest request, CancellationToken ct)
    {
        await validator.ValidateAndThrowAsync(request, ct);
        var me = currentUser.RequiredId;

        var imdb = request.RatingSource == TonightRatingSource.Imdb ? new ImdbBudget(request.MinRating!.Value) : null;
        // IMDb filtrində hər pillədən daha böyük hovuz götürülür — bir hissəsi reytinqə görə düşəcək
        var take = imdb is null ? TonightRules.MaxItems : TonightRules.ImdbLookups;

        // Pillələr ardıcıl birləşdirilir, çarx 12-yə qədər dolsun. Təkrarlar çıxarılır (watchlist-dəki film uyğun insanlardan da gələ bilər).
        var items = await KeepImdbAsync(await FromWatchlistAsync(me, request, take, ct), TonightRules.MaxItems, imdb, ct);
        var lead = items.Count >= TonightRules.MinItems ? TonightSources.Watchlist : null;

        if (items.Count < TonightRules.MaxItems)
        {
            var seen = items.Select(i => i.TitleId).ToHashSet();
            var pool = (await FromMatchesAsync(me, request, take, ct)).Where(c => !seen.Contains(c.TitleId));
            var loved = await KeepImdbAsync(pool, TonightRules.MaxItems - items.Count, imdb, ct);
            if (loved.Count > 0) { lead ??= TonightSources.Matches; items.AddRange(loved); }
        }

        if (items.Count < TonightRules.MaxItems && request.RatingSource == TonightRatingSource.Cinelog)
        {
            // TMDB populyarlarının Cinelog reytinqi adətən yoxdur — onların yerinə Cinelog-da yüksək qiymətlilər
            var seen = items.Select(i => i.TitleId).ToHashSet();
            var rated = (await FromCommunityAsync(me, request, ct))
                .Where(c => !seen.Contains(c.TitleId)).Take(TonightRules.MaxItems - items.Count).ToList();
            if (rated.Count > 0) { lead ??= TonightSources.Community; items.AddRange(rated); }
        }
        else if (items.Count < TonightRules.MaxItems)
        {
            var seen = items.Where(i => i.TmdbId != null).Select(i => (i.MediaType, i.TmdbId)).ToHashSet();
            var pool = (await FromPopularAsync(me, request, take, ct)).Where(c => !seen.Contains((c.MediaType, c.TmdbId)));
            var popular = await KeepImdbAsync(pool, TonightRules.MaxItems - items.Count, imdb, ct);
            if (popular.Count > 0) { lead ??= TonightSources.Popular; items.AddRange(popular); }
        }

        // Cavabın Source-u frontend-in zolağı üçündür: watchlist əsasdırsa zolaq yoxdur, əks halda ilk ehtiyat pillə
        return items.Count >= TonightRules.MinItems && lead is not null
            ? new TonightDto(lead, items)
            : new TonightDto(TonightSources.None, items);
    }

    /// <summary>Pillə 1: öz watchlist-im, təsadüfi sıra ilə.</summary>
    private async Task<List<TonightCandidateDto>> FromWatchlistAsync(Guid me, TonightRequest request, int take, CancellationToken ct)
    {
        var titles = db.WatchlistItems.AsNoTracking().Where(w => w.UserId == me).Select(w => w.Title);
        return await ApplyFilters(titles, request)
            .OrderBy(_ => EF.Functions.Random())
            .Take(take)
            .Select(t => new TonightCandidateDto(t.Id, t.TmdbId, t.MediaType, t.IsAnime, t.Name,
                t.ReleaseYear, t.PosterPath, t.GenreIds, TonightSources.Watchlist, null, null))
            .ToListAsync(ct);
    }

    /// <summary>
    /// Pillə 2: ən uyğun istifadəçilərin (bloklananlar xaric) 4★+ verdiyi, mənim qeyd etmədiyim filmlər.
    /// Ən çox bəyəniləndən başlayaraq ilk 30-dan təsadüfi 12 — hər dəfə eyni çarx çıxmasın.
    /// </summary>
    private async Task<List<TonightCandidateDto>> FromMatchesAsync(Guid me, TonightRequest request, int take, CancellationToken ct)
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
        var picked = ranked.Take(take).ToList();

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
    private async Task<List<TonightCandidateDto>> FromPopularAsync(Guid me, TonightRequest r, int take, CancellationToken ct)
    {
        var (mediaType, genre) = r.Type switch
        {
            TonightType.Tv => (MediaType.TvShow, r.Genre),
            TonightType.Anime => (MediaType.TvShow, (int?)AnimationGenreId),
            _ => (MediaType.Movie, r.Genre),
        };

        var logged = (await db.LogEntries.AsNoTracking()
            .Where(l => l.UserId == me && l.Title.MediaType == mediaType && l.Title.TmdbId != null)
            .Select(l => l.Title.TmdbId!.Value)
            .ToListAsync(ct)).ToHashSet();
        var excluded = Excluded.From(r);

        // Adətən ilk səhifə bəs edir; "Yeni çarx"da göstərilənlər çıxılandan sonra çatmasa, növbəti səhifələrə keçilir
        var fresh = new List<TitleSummaryDto>();
        try
        {
            for (var p = 1; p <= TonightRules.PopularPages && fresh.Count < take; p++)
            {
                var page = await titles.DiscoverAsync(new DiscoverTitlesRequest(
                    mediaType, genre, Year: null, r.Decade, TmdbPrefilter(r), TmdbDiscoverSort.Popular, Page: p), ct);
                fresh.AddRange(page.Items.Where(t => !logged.Contains(t.TmdbId) && !excluded.HasTmdb(t.MediaType, t.TmdbId)));
                if (!page.HasMore) break;
            }
        }
        catch (TmdbUnavailableException ex)
        {
            // Son pillədir: TMDB çökübsə, səhifə 500 yox, "film tapılmadı" göstərsin (alınan səhifələr qalır)
            logger.LogWarning(ex, "Tonight: TMDB populyar siyahısı alınmadı");
        }

        var shuffled = fresh.DistinctBy(t => t.TmdbId).ToArray();
        Random.Shared.Shuffle(shuffled);
        fresh = [.. shuffled];
        return fresh.Take(take)
            .Select(t => new TonightCandidateDto(null, t.TmdbId, t.MediaType, r.Type == TonightType.Anime, t.Name,
                t.ReleaseYear, t.PosterPath, [], TonightSources.Popular))
            .ToList();
    }

    /// <summary>
    /// IMDb filtrində TMDB-dən gələn populyarları qabaqcadan daraltmaq üçün: TMDB ortalaması IMDb-dən
    /// adətən ±0.5 fərqlənir, ona görə 1 bal aşağı sərhəd — dəqiq yoxlamanı sonra IMDb edir.
    /// </summary>
    private static decimal? TmdbPrefilter(TonightRequest r) =>
        r.RatingSource == TonightRatingSource.Imdb && r.MinRating is { } min ? Math.Max(0, min - 1) : null;

    /// <summary>
    /// Cinelog reytinq filtrində pillə 3: Cinelog istifadəçilərinin yüksək qiymət verdiyi, mənim qeyd etmədiyim filmlər.
    /// </summary>
    private async Task<List<TonightCandidateDto>> FromCommunityAsync(Guid me, TonightRequest request, CancellationToken ct)
    {
        var myTitles = db.LogEntries.Where(l => l.UserId == me).Select(l => l.TitleId);
        return await ApplyFilters(db.Titles.AsNoTracking(), request)
            .Where(t => !myTitles.Contains(t.Id))
            .OrderBy(_ => EF.Functions.Random())
            .Take(TonightRules.MaxItems)
            .Select(t => new TonightCandidateDto(t.Id, t.TmdbId, t.MediaType, t.IsAnime, t.Name,
                t.ReleaseYear, t.PosterPath, t.GenreIds, TonightSources.Community, null, null))
            .ToListAsync(ct);
    }

    /// <summary>Bir sorğu üçün IMDb yoxlamalarının limiti (bütün pillələr bölüşür).</summary>
    private sealed class ImdbBudget(decimal min)
    {
        public decimal Min { get; } = min;
        public int Left { get; set; } = TonightRules.ImdbLookups;
    }

    /// <summary>
    /// IMDb filtri yoxdursa hovuzun ilk <paramref name="want"/> filmi. Varsa: filmlər 12-lik dəstələrlə paralel yoxlanır,
    /// reytinqi bilinməyən (IMDb id yoxdur, OMDb cavab vermədi) film düşür.
    /// </summary>
    private async Task<List<TonightCandidateDto>> KeepImdbAsync(
        IEnumerable<TonightCandidateDto> pool, int want, ImdbBudget? budget, CancellationToken ct)
    {
        if (budget is null) return pool.Take(want).ToList();

        var queue = pool.Where(c => c.TmdbId != null).ToList();
        var kept = new List<TonightCandidateDto>();
        var next = 0;
        while (kept.Count < want && next < queue.Count && budget.Left > 0)
        {
            var batch = queue.Skip(next).Take(Math.Min(TonightRules.MaxItems, budget.Left)).ToList();
            next += batch.Count;
            budget.Left -= batch.Count;
            var ratings = await Task.WhenAll(batch.Select(c => ImdbRatingOrNullAsync(c, ct)));
            kept.AddRange(batch.Where((_, i) => ratings[i] >= budget.Min));
        }
        return kept.Take(want).ToList();
    }

    private async Task<decimal?> ImdbRatingOrNullAsync(TonightCandidateDto c, CancellationToken ct)
    {
        try
        {
            return (await titles.GetImdbRatingAsync(c.MediaType, c.TmdbId!.Value, ct))?.Rating;
        }
        catch (TmdbUnavailableException ex)
        {
            logger.LogWarning(ex, "Tonight: IMDb reytinqi üçün TMDB cavab vermədi ({TmdbId})", c.TmdbId);
            return null;
        }
    }

    /// <summary>"Yeni çarx" istisnaları: TMDB açarları ("Movie:603") və TMDB-siz başlıqların Guid-i. Tanınmayan açar sayılmır.</summary>
    private sealed record Excluded(List<Guid> Ids, List<int> Movies, List<int> Shows)
    {
        public static Excluded From(TonightRequest r)
        {
            var result = new Excluded([], [], []);
            foreach (var key in r.Exclude ?? [])
            {
                if (Guid.TryParse(key, out var id)) { result.Ids.Add(id); continue; }
                var parts = key.Split(':');
                if (parts.Length != 2 || !int.TryParse(parts[1], out var tmdbId)) continue;
                if (parts[0].Equals(nameof(MediaType.Movie), StringComparison.OrdinalIgnoreCase)) result.Movies.Add(tmdbId);
                else if (parts[0].Equals(nameof(MediaType.TvShow), StringComparison.OrdinalIgnoreCase)) result.Shows.Add(tmdbId);
            }
            return result;
        }

        public bool HasTmdb(MediaType type, int tmdbId) =>
            (type == MediaType.Movie ? Movies : Shows).Contains(tmdbId);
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

    /// <summary>Bazadakı başlıqlara növ/janr/onillik və Cinelog reytinq filtri (pillə 1, 2 və Cinelog pilləsi eyni qaydanı işlədir).</summary>
    private IQueryable<Title> ApplyFilters(IQueryable<Title> query, TonightRequest r)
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
        var excluded = Excluded.From(r);
        if (excluded.Ids.Count > 0) query = query.Where(t => !excluded.Ids.Contains(t.Id));
        if (excluded.Movies.Count > 0)
            query = query.Where(t => !(t.MediaType == MediaType.Movie && t.TmdbId != null && excluded.Movies.Contains(t.TmdbId.Value)));
        if (excluded.Shows.Count > 0)
            query = query.Where(t => !(t.MediaType == MediaType.TvShow && t.TmdbId != null && excluded.Shows.Contains(t.TmdbId.Value)));
        if (r.RatingSource == TonightRatingSource.Cinelog && r.MinRating is { } min)
        {
            var rated = CinelogRatedTitleIds(min);
            query = query.Where(t => rated.Contains(t.Id));
        }
        return query;
    }

    /// <summary>
    /// Cinelog ortalaması ən azı <paramref name="min"/> olan başlıqlar. Hər istifadəçi bir dəfə sayılır
    /// (yenidən baxışlarda öz qiymətlərinin ortası) — film səhifəsindəki ortalama ilə yaxın nəticə.
    /// </summary>
    private IQueryable<Guid> CinelogRatedTitleIds(decimal min) =>
        db.LogEntries
            .Where(l => l.Rating != null)
            .GroupBy(l => new { l.TitleId, l.UserId })
            .Select(g => new { g.Key.TitleId, Rating = g.Average(l => l.Rating!.Value) })
            .GroupBy(x => x.TitleId)
            .Where(g => g.Average(x => x.Rating) >= min)
            .Select(g => g.Key);
}
