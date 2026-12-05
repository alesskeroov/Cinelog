using Cinelog.Application.Abstractions;
using Cinelog.Application.Common;
using Cinelog.Application.Common.Exceptions;
using Cinelog.Domain.Entities;
using Cinelog.Domain.Enums;
using FluentValidation;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;

namespace Cinelog.Application.Features.Titles;

/// <summary>
/// Film/serial axtarışı və bazaya gətirilməsi.
/// TMDB nəticələri yaddaşda (IMemoryCache) saxlanır ki, eyni axtarış hər dəfə TMDB-yə getməsin.
/// Başlıq bazaya yalnız kimsə onu açanda yazılır ("lazy import"), bütün TMDB-ni kopyalamırıq.
/// </summary>
public sealed class TitleService(
    IAppDbContext db,
    ITmdbClient tmdb,
    IImdbRatingClient imdb,
    IMemoryCache cache,
    TimeProvider time,
    IValidator<SearchTitlesRequest> searchValidator,
    IValidator<DiscoverTitlesRequest> discoverValidator,
    ICurrentUser currentUser)
{
    private const int PopularMovieCount = 12;
    private const int PopularShowCount = 8;
    private const int OnboardingCount = 20;
    private const int CommunityCount = 8;
    private const int CommunityMinRaters = 3;
    private static readonly TimeSpan CommunityCacheDuration = TimeSpan.FromMinutes(30);
    private static readonly TimeSpan SearchCacheDuration = TimeSpan.FromMinutes(10);
    private static readonly TimeSpan PopularCacheDuration = TimeSpan.FromHours(6);
    private static readonly TimeSpan DetailsCacheDuration = TimeSpan.FromHours(24);
    private static readonly TimeSpan DiscoverCacheDuration = TimeSpan.FromHours(1);

    private DateTime Now => time.GetUtcNow().UtcDateTime;

    public async Task<IReadOnlyList<TitleSummaryDto>> SearchAsync(SearchTitlesRequest request, CancellationToken ct)
    {
        await searchValidator.ValidateAndThrowAsync(request, ct);
        var query = request.Q.Trim();

        // "Inception" və "inception" eyni açardır
        var result = await cache.GetOrCreateAsync($"titles:search:{ContentLanguage.Tmdb}:{query.ToLowerInvariant()}", async entry =>
        {
            entry.AbsoluteExpirationRelativeToNow = SearchCacheDuration;
            var items = await tmdb.SearchAsync(query, ct);
            return (IReadOnlyList<TitleSummaryDto>)items.Select(ToSummary).ToList();
        });
        return result!;
    }

    public async Task<IReadOnlyList<TitleSummaryDto>> GetPopularAsync(CancellationToken ct)
    {
        var result = await cache.GetOrCreateAsync($"titles:popular:{ContentLanguage.Tmdb}", async entry =>
        {
            entry.AbsoluteExpirationRelativeToNow = PopularCacheDuration;
            var movies = await tmdb.GetPopularAsync(MediaType.Movie, ct);
            var shows = await tmdb.GetPopularAsync(MediaType.TvShow, ct);
            return Interleave(movies.Take(PopularMovieCount), shows.Take(PopularShowCount));
        });
        return result!;
    }

    /// <summary>
    /// Onboarding üçün 20 başlıq. Məqsəd: yeni istifadəçinin reytinqləri başqaları ilə üst-üstə düşsün
    /// (uyğunluq üçün ən azı 5 ortaq film lazımdır). TMDB-nin "indi populyar" siyahısı hər gün dəyişir,
    /// ona görə əsas hissə sabitdir:
    ///   1) Cinelog-da ən çox qiymətləndirilən başlıqlar (ən azı 3 nəfər) — başqaları artıq bunları qiymətləndirib;
    ///   2) sabit "lövbər" başlıqlar — hamının tanıdığı, zövqə görə fikir ayrılan klassiklər;
    ///   3) çatmayan yer TMDB populyar siyahısından doldurulur.
    /// 1 və 2 növbə ilə düzülür, təkrarlar atılır.
    /// </summary>
    public async Task<IReadOnlyList<TitleSummaryDto>> GetOnboardingAsync(CancellationToken ct)
    {
        var community = await cache.GetOrCreateAsync("titles:onboarding:community", async entry =>
        {
            entry.AbsoluteExpirationRelativeToNow = CommunityCacheDuration;
            return await GetMostRatedAsync(ct);
        }) ?? [];
        var anchors = await cache.GetOrCreateAsync($"titles:onboarding:anchors:{ContentLanguage.Tmdb}", async entry =>
        {
            entry.AbsoluteExpirationRelativeToNow = DetailsCacheDuration;
            return await GetAnchorsAsync(ct);
        }) ?? [];

        var result = new List<TitleSummaryDto>();
        var seen = new HashSet<(MediaType, int)>();
        void Add(TitleSummaryDto t) { if (result.Count < OnboardingCount && seen.Add((t.MediaType, t.TmdbId))) result.Add(t); }

        for (var i = 0; i < Math.Max(community.Count, anchors.Count); i++)
        {
            if (i < community.Count) Add(community[i]);
            if (i < anchors.Count) Add(anchors[i]);
        }
        if (result.Count < OnboardingCount)
            foreach (var t in await GetPopularAsync(ct)) Add(t);
        return result;
    }

    /// <summary>Cinelog-da ən çox adamın qiymətləndirdiyi TMDB başlıqları (hər adam bir dəfə sayılır).</summary>
    private async Task<IReadOnlyList<TitleSummaryDto>> GetMostRatedAsync(CancellationToken ct)
    {
        var top = await db.LogEntries.AsNoTracking()
            .Where(l => l.Rating != null && l.Title.TmdbId != null)
            .GroupBy(l => l.TitleId)
            .Select(g => new { TitleId = g.Key, Raters = g.Select(l => l.UserId).Distinct().Count() })
            .Where(x => x.Raters >= CommunityMinRaters)
            .OrderByDescending(x => x.Raters).ThenBy(x => x.TitleId)
            .Take(CommunityCount)
            .ToListAsync(ct);
        var ids = top.Select(x => x.TitleId).ToList();
        var titles = await db.Titles.AsNoTracking().Where(t => ids.Contains(t.Id)).ToDictionaryAsync(t => t.Id, ct);
        return top.Where(x => titles.ContainsKey(x.TitleId))
            .Select(x => titles[x.TitleId])
            .Select(t => new TitleSummaryDto(t.TmdbId!.Value, t.MediaType, t.Name, t.ReleaseYear, t.PosterPath, null))
            .ToList();
    }

    /// <summary>Lövbər başlıqlar TMDB-dən (24 saat cache). TMDB-də tapılmayan atlanır.</summary>
    private async Task<IReadOnlyList<TitleSummaryDto>> GetAnchorsAsync(CancellationToken ct)
    {
        var result = new List<TitleSummaryDto>();
        foreach (var (mediaType, tmdbId) in OnboardingAnchors.All)
        {
            var d = await tmdb.GetDetailsAsync(tmdbId, mediaType, ct);
            if (d is not null) result.Add(new TitleSummaryDto(d.TmdbId, d.MediaType, d.Name, d.ReleaseYear, d.PosterPath, null));
        }
        return result;
    }

    /// <summary>
    /// Kateqoriya üzrə gəzinti (Letterboxd-dakı "Browse by"): janr, il/onillik, minimum reytinq, sıralama.
    /// Eyni süzgəc 1 saat cache-də saxlanır.
    /// </summary>
    public async Task<PagedResult<TitleSummaryDto>> DiscoverAsync(DiscoverTitlesRequest request, CancellationToken ct)
    {
        await discoverValidator.ValidateAndThrowAsync(request, ct);
        var today = DateOnly.FromDateTime(Now);

        var key = $"titles:discover:{ContentLanguage.Tmdb}:{request.MediaType}:{request.Genre}:{request.Year}:{request.Decade}:{request.MinRating}:{request.Sort}:{request.Page}:{today}";
        var result = await cache.GetOrCreateAsync(key, async entry =>
        {
            entry.AbsoluteExpirationRelativeToNow = DiscoverCacheDuration;
            var page = await tmdb.DiscoverAsync(new TmdbDiscoverQuery(
                request.MediaType, request.Genre, request.Year, request.Decade, request.MinRating,
                request.Sort, request.Page, ReleasedBefore: today), ct);
            return new PagedResult<TitleSummaryDto>(page.Items.Select(ToSummary).ToList(), page.Page, page.Page < page.TotalPages);
        });
        return result!;
    }

    /// <summary>Lent üçün: hazırda kinoteatrlarda olan ən yeni filmlər (6 saat cache).</summary>
    public async Task<IReadOnlyList<TitleSummaryDto>> GetNowPlayingAsync(CancellationToken ct)
    {
        var result = await cache.GetOrCreateAsync($"titles:now-playing:{ContentLanguage.Tmdb}", async entry =>
        {
            entry.AbsoluteExpirationRelativeToNow = PopularCacheDuration;
            var items = await tmdb.GetNowPlayingAsync(ct);
            return (IReadOnlyList<TitleSummaryDto>)items.Select(ToSummary).ToList();
        });
        return result!;
    }

    /// <summary>Mətni olan rəylər (20-lik səhifələrlə). popular = ən çox bəyənilən yuxarıda, əks halda yenidən köhnəyə.</summary>
    public async Task<PagedResult<ReviewDto>> GetReviewsAsync(Guid titleId, int page, bool popular, CancellationToken ct)
    {
        page = Math.Max(1, page);
        const int pageSize = 20;

        var viewer = currentUser.Id;
        var filtered = db.LogEntries.AsNoTracking()
            .Where(l => l.TitleId == titleId && l.Review != null)
            .Where(l => viewer == null || !db.Blocks.Any(b =>
                (b.BlockerId == viewer && b.BlockedId == l.UserId) || (b.BlockerId == l.UserId && b.BlockedId == viewer)));
        var ordered = popular
            ? filtered.OrderByDescending(l => db.ReviewLikes.Count(x => x.LogEntryId == l.Id)).ThenByDescending(l => l.CreatedAt).ThenByDescending(l => l.Id)
            : filtered.OrderByDescending(l => l.CreatedAt).ThenByDescending(l => l.Id);
        var rows = await ordered
            .Skip((page - 1) * pageSize).Take(pageSize + 1)
            .Select(l => new ReviewDto(
                l.Id, new UserSummaryDto(l.User.UserName, l.User.DisplayName, l.User.AvatarUrl),
                l.Rating, l.Review!, l.ContainsSpoilers, l.CreatedAt,
                db.ReviewLikes.Count(x => x.LogEntryId == l.Id),
                viewer != null && db.ReviewLikes.Any(x => x.LogEntryId == l.Id && x.UserId == viewer),
                db.TitleLikes.Any(x => x.TitleId == l.TitleId && x.UserId == l.UserId),
                db.ReviewComments.Count(c => c.LogEntryId == l.Id)))
            .ToListAsync(ct);

        return new PagedResult<ReviewDto>(rows.Take(pageSize).ToList(), page, rows.Count > pageSize);
    }

    public async Task<TitleDto> GetByIdAsync(Guid id, CancellationToken ct)
    {
        var title = await db.Titles.AsNoTracking().FirstOrDefaultAsync(t => t.Id == id, ct)
            ?? throw new NotFoundException("Başlıq tapılmadı.");
        return await LocalizeAsync(TitleDto.From(title), ct);
    }

    /// <summary>Başlıq bazadadırsa onu qaytarır; yoxdursa TMDB-dən gətirib yazır.</summary>
    public async Task<TitleDto> GetOrImportAsync(MediaType mediaType, int tmdbId, CancellationToken ct)
    {
        var existing = await FindByTmdbIdAsync(mediaType, tmdbId, ct);
        if (existing is not null) return await LocalizeAsync(TitleDto.From(existing), ct);

        TmdbTitleDetails? details;
        using (ContentLanguage.UseDefault())   // bazaya həmişə ingiliscə yazılır
            details = await tmdb.GetDetailsAsync(tmdbId, mediaType, ct);
        if (details is null) throw new NotFoundException("Başlıq tapılmadı.");

        var title = Title.FromTmdb(
            details.TmdbId, details.MediaType, details.Name, details.OriginalName, details.Overview,
            details.ReleaseYear, details.PosterPath, details.BackdropPath, details.OriginalLanguage,
            details.IsAnime, Now, details.GenreIds);
        db.Titles.Add(title);

        try
        {
            await db.SaveChangesAsync(ct);
            return await LocalizeAsync(TitleDto.From(title), ct);
        }
        catch (DbUpdateException)
        {
            // Eyni anda başqa sorğu eyni başlığı artıq yazıb (unikal indeks: tmdb_id + media_type).
            // Öz nüsxəmizi atırıq və onunkunu qaytarırıq.
            db.Titles.Entry(title).State = EntityState.Detached;
            var winner = await FindByTmdbIdAsync(mediaType, tmdbId, ct);
            if (winner is null) throw;   // başqa səbəbdən xəta — gizlətmirik
            return await LocalizeAsync(TitleDto.From(winner), ct);
        }
    }

    /// <summary>
    /// Janrı olmayan köhnə başlıqları TMDB-dən doldurur (janr sahəsi sonradan əlavə olunub).
    /// <paramref name="after"/>: kursor — bu Id-dən sonrakı başlıqlar; TMDB-də janrı olmayan başlıq
    /// boş qalır, kursor sayəsində eyni işlətmədə ikinci dəfə soruşulmur. Qaytarır: son baxılan Id (bitibsə null).
    /// </summary>
    public async Task<Guid?> BackfillGenresAsync(Guid? after, int batchSize, CancellationToken ct)
    {
        var batch = await db.Titles
            .Where(t => t.TmdbId != null && t.GenreIds.Length == 0)
            .Where(t => after == null || t.Id.CompareTo(after.Value) > 0)
            .OrderBy(t => t.Id)
            .Take(batchSize)
            .ToListAsync(ct);
        if (batch.Count == 0) return null;

        foreach (var title in batch)
        {
            TmdbTitleDetails? details;
            using (ContentLanguage.UseDefault())
                details = await tmdb.GetDetailsAsync(title.TmdbId!.Value, title.MediaType, ct);
            if (details?.GenreIds is { Count: > 0 } genres) title.SetGenres(genres);
        }
        await db.SaveChangesAsync(ct);
        return batch[^1].Id;
    }

    /// <summary>
    /// Film səhifəsinin TMDB + IMDb hissəsi (janr, rejissor, aktyorlar, IMDb reytinqi).
    /// 24 saat cache-də saxlanır: həm TMDB, həm də OMDb-nin gündəlik limiti var.
    /// TMDB çöksə 503 (TmdbUnavailableException), IMDb alınmasa sadəcə Imdb = null.
    /// </summary>
    public async Task<TitleDetailsDto> GetDetailsAsync(Guid id, CancellationToken ct)
    {
        var title = await db.Titles.AsNoTracking()
            .Where(t => t.Id == id)
            .Select(t => new { t.TmdbId, t.MediaType })
            .FirstOrDefaultAsync(ct)
            ?? throw new NotFoundException("Başlıq tapılmadı.");

        // Əl ilə əlavə olunmuş (TMDB-də olmayan) başlıq
        if (title.TmdbId is not { } tmdbId) return TitleDetailsDto.Empty;
        return await GetDetailsByTmdbAsync(title.MediaType, tmdbId, ct);
    }

    /// <summary>
    /// IMDb reytinqi TMDB id ilə (başlıq bazada olmaya bilər). Film səhifəsi ilə eyni 24 saatlıq cache-i işlədir.
    /// Bilinmirsə (IMDb id yoxdur, OMDb açarı yoxdur, servis cavab vermədi) null.
    /// </summary>
    public async Task<ImdbRatingDto?> GetImdbRatingAsync(MediaType mediaType, int tmdbId, CancellationToken ct) =>
        (await GetDetailsByTmdbAsync(mediaType, tmdbId, ct)).Imdb;

    private async Task<TitleDetailsDto> GetDetailsByTmdbAsync(MediaType mediaType, int tmdbId, CancellationToken ct)
    {
        var result = await cache.GetOrCreateAsync($"titles:details:{ContentLanguage.Tmdb}:{mediaType}:{tmdbId}", async entry =>
        {
            entry.AbsoluteExpirationRelativeToNow = DetailsCacheDuration;
            var extras = await tmdb.GetExtrasAsync(tmdbId, mediaType, ct);
            if (extras is null) return TitleDetailsDto.Empty;

            var rating = extras.ImdbId is null ? null : await imdb.GetRatingAsync(extras.ImdbId, ct);
            return new TitleDetailsDto(
                extras.ImdbId,
                extras.RuntimeMinutes,
                extras.Genres.Select(g => new GenreDto(g.Id, g.Name)).ToList(),
                extras.CountryCodes,
                extras.LanguageCodes,
                extras.Directors.Select(ToCreditDto).ToList(),
                extras.Cast.Select(ToCreditDto).ToList(),
                extras.Crew.Select(ToCreditDto).ToList(),
                rating is null ? null : new ImdbRatingDto(rating.Rating, rating.Votes));
        });
        return result!;
    }

    /// <summary>
    /// Cinelog daxili statistikası: orta qiymət, qiymət sayı, neçə nəfər izləyib, paylanma.
    /// Cache-siz: yeni qeyd dərhal görünsün. Bir istifadəçinin bir neçə qeydi varsa (yenidən baxış),
    /// yalnız ən son qiymətli qeydi sayılır ki, eyni adam ortalamaya iki dəfə düşməsin.
    /// </summary>
    public async Task<TitleStatsDto> GetStatsAsync(Guid id, CancellationToken ct)
    {
        if (!await db.Titles.AnyAsync(t => t.Id == id, ct))
            throw new NotFoundException("Başlıq tapılmadı.");

        var logs = db.LogEntries.AsNoTracking().Where(l => l.TitleId == id);
        var watchedCount = await logs.Select(l => l.UserId).Distinct().CountAsync(ct);

        // Hər istifadəçinin ən son qiyməti (bazada qruplaşdırılır, yaddaşa yalnız qiymətlər gəlir)
        var ratings = await logs
            .Where(l => l.Rating != null)
            .GroupBy(l => l.UserId)
            .Select(g => g.OrderByDescending(l => l.CreatedAt).Select(l => l.Rating!.Value).First())
            .ToListAsync(ct);

        var distribution = new int[10];
        foreach (var r in ratings) distribution[(int)(r * 2) - 1]++;   // 0.5 → 0-cı xana, 5 → 9-cu

        decimal? average = ratings.Count == 0 ? null : Math.Round(ratings.Average(), 1);
        var likeCount = await db.TitleLikes.CountAsync(l => l.TitleId == id, ct);
        return new TitleStatsDto(average, ratings.Count, watchedCount, distribution, likeCount);
    }

    private static CreditDto ToCreditDto(TmdbCredit c) => new(c.PersonId, c.Name, c.Role, c.ProfilePath);

    private Task<Title?> FindByTmdbIdAsync(MediaType mediaType, int tmdbId, CancellationToken ct) =>
        db.Titles.AsNoTracking().FirstOrDefaultAsync(t => t.TmdbId == tmdbId && t.MediaType == mediaType, ct);

    /// <summary>
    /// Film səhifəsi üçün: bazadakı ingiliscə ad və təsvir sorğunun dilindəki (məs. rusca) variantla əvəz olunur.
    /// TMDB-də tərcümə yoxdursa və ya TMDB cavab vermirsə, ingiliscə qalır. 24 saat cache.
    /// </summary>
    private async Task<TitleDto> LocalizeAsync(TitleDto dto, CancellationToken ct)
    {
        if (ContentLanguage.IsDefault || dto.TmdbId is not { } tmdbId) return dto;
        try
        {
            var localized = await cache.GetOrCreateAsync($"titles:localized:{ContentLanguage.Tmdb}:{dto.MediaType}:{tmdbId}", async entry =>
            {
                entry.AbsoluteExpirationRelativeToNow = DetailsCacheDuration;
                return await tmdb.GetDetailsAsync(tmdbId, dto.MediaType, ct);
            });
            if (localized is null) return dto;
            return dto with
            {
                Name = string.IsNullOrWhiteSpace(localized.Name) ? dto.Name : localized.Name,
                Overview = string.IsNullOrWhiteSpace(localized.Overview) ? dto.Overview : localized.Overview,
            };
        }
        catch (TmdbUnavailableException)
        {
            return dto;   // tərcümə vacib deyil — səhifə ingiliscə açılsın
        }
    }

    private static TitleSummaryDto ToSummary(TmdbSearchItem i) =>
        new(i.TmdbId, i.MediaType, i.Name, i.ReleaseYear, i.PosterPath, i.VoteAverage);

    /// <summary>Film, serial, film, serial... — onboarding-də növbə ilə görünsün deyə.</summary>
    private static IReadOnlyList<TitleSummaryDto> Interleave(IEnumerable<TmdbSearchItem> first, IEnumerable<TmdbSearchItem> second)
    {
        var result = new List<TitleSummaryDto>();
        using var a = first.GetEnumerator();
        using var b = second.GetEnumerator();
        bool hasA = true, hasB = true;
        while (hasA || hasB)
        {
            if (hasA && (hasA = a.MoveNext())) result.Add(ToSummary(a.Current));
            if (hasB && (hasB = b.MoveNext())) result.Add(ToSummary(b.Current));
        }
        return result;
    }
}
