using Cinelog.Application.Abstractions;
using Microsoft.EntityFrameworkCore;

namespace Cinelog.Application.Common;

/// <summary>
/// Profilin görünüşü: banner (seçilmiş filmin geniş kadrı), profil rəngi və ən çox sevdiyi janrlar.
/// Kartları bir-birindən fərqləndirir və zövqü ilk baxışdan göstərir.
/// </summary>
public sealed record ProfileLookDto(string? BannerPath, Guid? BannerTitleId, string? AccentColor, IReadOnlyList<int> TopGenreIds);

/// <summary>
/// İnsan kartları üçün qısa məlumat (bir neçə nəfər üçün birdən, sabit sayda sorğu ilə):
/// bio, qiymətləndirilmiş film sayı, izləyici sayı, görünüş və sevimli filmlər.
/// </summary>
public static class PersonStats
{
    /// <summary>Sevimli janr: istifadəçinin ən azı bu qədər verdiyi filmlər sayılır.</summary>
    public const decimal LikedRating = 3.5m;
    public const int TopGenreCount = 2;

    public sealed record Stats(string? Bio, int RatedCount, int Followers, ProfileLookDto Look, IReadOnlyList<TitleRefDto> Favorites);

    public static async Task<IReadOnlyDictionary<Guid, Stats>> LoadAsync(IAppDbContext db, IReadOnlyCollection<Guid> ids, CancellationToken ct)
    {
        if (ids.Count == 0) return new Dictionary<Guid, Stats>();

        var users = await db.Users.Where(u => ids.Contains(u.Id))
            .Select(u => new { u.Id, u.Bio, u.BannerTitleId, BannerPath = u.BannerTitle != null ? u.BannerTitle.BackdropPath : null, u.AccentColor })
            .ToListAsync(ct);
        var rated = await db.LogEntries.Where(l => ids.Contains(l.UserId) && l.Rating != null)
            .GroupBy(l => l.UserId).Select(g => new { UserId = g.Key, Count = g.Select(l => l.TitleId).Distinct().Count() })
            .ToDictionaryAsync(x => x.UserId, x => x.Count, ct);
        var followers = await db.Follows.Where(f => ids.Contains(f.FolloweeId))
            .GroupBy(f => f.FolloweeId).Select(g => new { UserId = g.Key, Count = g.Count() })
            .ToDictionaryAsync(x => x.UserId, x => x.Count, ct);
        var favorites = (await db.FavoriteTitles.Where(f => ids.Contains(f.UserId))
            .OrderBy(f => f.Position)
            .Select(f => new { f.UserId, Title = new TitleRefDto(f.Title.Id, f.Title.TmdbId, f.Title.MediaType, f.Title.Name, f.Title.PosterPath, f.Title.ReleaseYear) })
            .ToListAsync(ct)).ToLookup(f => f.UserId, f => f.Title);
        var genres = await LoadTopGenresAsync(db, ids, ct);

        return users.ToDictionary(u => u.Id, u => new Stats(
            u.Bio, rated.GetValueOrDefault(u.Id), followers.GetValueOrDefault(u.Id),
            new ProfileLookDto(u.BannerPath, u.BannerTitleId, u.AccentColor, genres.GetValueOrDefault(u.Id) ?? []),
            favorites[u.Id].ToList()));
    }

    /// <summary>
    /// Hər istifadəçinin ən çox sevdiyi janrlar: yüksək qiymət verdiyi (≥ 3.5) filmlərin janrları sayılır.
    /// Sayma bazada aparılır (integer[] → unnest), yaddaşa yalnız (istifadəçi, janr, say) sətirləri gəlir.
    /// </summary>
    public static async Task<IReadOnlyDictionary<Guid, IReadOnlyList<int>>> LoadTopGenresAsync(
        IAppDbContext db, IReadOnlyCollection<Guid> ids, CancellationToken ct)
    {
        var counts = await db.LogEntries
            .Where(l => ids.Contains(l.UserId) && l.Rating >= LikedRating)
            .SelectMany(l => l.Title.GenreIds, (l, genre) => new { l.UserId, Genre = genre })
            .GroupBy(x => new { x.UserId, x.Genre })
            .Select(g => new { g.Key.UserId, g.Key.Genre, Count = g.Count() })
            .ToListAsync(ct);

        return counts.GroupBy(c => c.UserId).ToDictionary(
            g => g.Key,
            g => (IReadOnlyList<int>)g.OrderByDescending(c => c.Count).ThenBy(c => c.Genre).Take(TopGenreCount).Select(c => c.Genre).ToList());
    }
}
