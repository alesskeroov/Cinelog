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
    IMemoryCache cache,
    TimeProvider time,
    IValidator<SearchTitlesRequest> searchValidator,
    ICurrentUser currentUser)
{
    private const int PopularMovieCount = 12;
    private const int PopularShowCount = 8;
    private static readonly TimeSpan SearchCacheDuration = TimeSpan.FromMinutes(10);
    private static readonly TimeSpan PopularCacheDuration = TimeSpan.FromHours(6);

    private DateTime Now => time.GetUtcNow().UtcDateTime;

    public async Task<IReadOnlyList<TitleSummaryDto>> SearchAsync(SearchTitlesRequest request, CancellationToken ct)
    {
        await searchValidator.ValidateAndThrowAsync(request, ct);
        var query = request.Q.Trim();

        // "Inception" və "inception" eyni açardır
        var result = await cache.GetOrCreateAsync($"titles:search:{query.ToLowerInvariant()}", async entry =>
        {
            entry.AbsoluteExpirationRelativeToNow = SearchCacheDuration;
            var items = await tmdb.SearchAsync(query, ct);
            return (IReadOnlyList<TitleSummaryDto>)items.Select(ToSummary).ToList();
        });
        return result!;
    }

    public async Task<IReadOnlyList<TitleSummaryDto>> GetPopularAsync(CancellationToken ct)
    {
        var result = await cache.GetOrCreateAsync("titles:popular", async entry =>
        {
            entry.AbsoluteExpirationRelativeToNow = PopularCacheDuration;
            var movies = await tmdb.GetPopularAsync(MediaType.Movie, ct);
            var shows = await tmdb.GetPopularAsync(MediaType.TvShow, ct);
            return Interleave(movies.Take(PopularMovieCount), shows.Take(PopularShowCount));
        });
        return result!;
    }

    /// <summary>Mətni olan rəylər, yenidən köhnəyə (20-lik səhifələrlə).</summary>
    public async Task<PagedResult<ReviewDto>> GetReviewsAsync(Guid titleId, int page, CancellationToken ct)
    {
        page = Math.Max(1, page);
        const int pageSize = 20;

        var viewer = currentUser.Id;
        var rows = await db.LogEntries.AsNoTracking()
            .Where(l => l.TitleId == titleId && l.Review != null)
            .Where(l => viewer == null || !db.Blocks.Any(b =>
                (b.BlockerId == viewer && b.BlockedId == l.UserId) || (b.BlockerId == l.UserId && b.BlockedId == viewer)))
            .OrderByDescending(l => l.CreatedAt).ThenByDescending(l => l.Id)
            .Skip((page - 1) * pageSize).Take(pageSize + 1)
            .Select(l => new ReviewDto(
                l.Id, new UserSummaryDto(l.User.UserName, l.User.DisplayName, l.User.AvatarUrl),
                l.Rating, l.Review!, l.ContainsSpoilers, l.CreatedAt))
            .ToListAsync(ct);

        return new PagedResult<ReviewDto>(rows.Take(pageSize).ToList(), page, rows.Count > pageSize);
    }

    public async Task<TitleDto> GetByIdAsync(Guid id, CancellationToken ct)
    {
        var title = await db.Titles.AsNoTracking().FirstOrDefaultAsync(t => t.Id == id, ct)
            ?? throw new NotFoundException("Başlıq tapılmadı.");
        return TitleDto.From(title);
    }

    /// <summary>Başlıq bazadadırsa onu qaytarır; yoxdursa TMDB-dən gətirib yazır.</summary>
    public async Task<TitleDto> GetOrImportAsync(MediaType mediaType, int tmdbId, CancellationToken ct)
    {
        var existing = await FindByTmdbIdAsync(mediaType, tmdbId, ct);
        if (existing is not null) return TitleDto.From(existing);

        var details = await tmdb.GetDetailsAsync(tmdbId, mediaType, ct)
            ?? throw new NotFoundException("Başlıq tapılmadı.");

        var title = Title.FromTmdb(
            details.TmdbId, details.MediaType, details.Name, details.OriginalName, details.Overview,
            details.ReleaseYear, details.PosterPath, details.BackdropPath, details.OriginalLanguage,
            details.IsAnime, Now);
        db.Titles.Add(title);

        try
        {
            await db.SaveChangesAsync(ct);
            return TitleDto.From(title);
        }
        catch (DbUpdateException)
        {
            // Eyni anda başqa sorğu eyni başlığı artıq yazıb (unikal indeks: tmdb_id + media_type).
            // Öz nüsxəmizi atırıq və onunkunu qaytarırıq.
            db.Titles.Entry(title).State = EntityState.Detached;
            var winner = await FindByTmdbIdAsync(mediaType, tmdbId, ct);
            if (winner is null) throw;   // başqa səbəbdən xəta — gizlətmirik
            return TitleDto.From(winner);
        }
    }

    private Task<Title?> FindByTmdbIdAsync(MediaType mediaType, int tmdbId, CancellationToken ct) =>
        db.Titles.AsNoTracking().FirstOrDefaultAsync(t => t.TmdbId == tmdbId && t.MediaType == mediaType, ct);

    private static TitleSummaryDto ToSummary(TmdbSearchItem i) => new(i.TmdbId, i.MediaType, i.Name, i.ReleaseYear, i.PosterPath);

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
