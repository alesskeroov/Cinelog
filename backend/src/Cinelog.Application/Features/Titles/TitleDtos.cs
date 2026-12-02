using Cinelog.Application.Common;
using Cinelog.Domain.Entities;
using Cinelog.Domain.Enums;

namespace Cinelog.Application.Features.Titles;

/// <summary>Axtarış/populyar siyahıdakı başlıq. Hələ bazada olmaya bilər, ona görə daxili Id yoxdur.</summary>
public sealed record TitleSummaryDto(int TmdbId, MediaType MediaType, string Name, int? ReleaseYear, string? PosterPath);

/// <summary>Bazadakı başlıq (qeyd etmək üçün Id lazımdır).</summary>
public sealed record TitleDto(
    Guid Id, int? TmdbId, MediaType MediaType, string Name, string? OriginalName, string? Overview,
    int? ReleaseYear, string? PosterPath, string? BackdropPath, bool IsAnime)
{
    public static TitleDto From(Title t) => new(
        t.Id, t.TmdbId, t.MediaType, t.Name, t.OriginalName, t.Overview,
        t.ReleaseYear, t.PosterPath, t.BackdropPath, t.IsAnime);
}

public sealed record SearchTitlesRequest(string Q);

public sealed record GenreDto(int Id, string Name);

/// <summary>Role: aktyor üçün personaj, heyət üçün vəzifə (Director, Screenplay, Creator...).</summary>
public sealed record CreditDto(int PersonId, string Name, string? Role, string? ProfilePath);

public sealed record ImdbRatingDto(decimal Rating, int Votes);

/// <summary>
/// Film səhifəsinin TMDB/IMDb hissəsi. Ölkə (ISO 3166-1) və dil (ISO 639-1) kodla gəlir —
/// adlarını frontend istifadəçinin dilində göstərir. TMDB-də olmayan başlıq üçün siyahılar boşdur.
/// </summary>
public sealed record TitleDetailsDto(
    string? ImdbId,
    int? RuntimeMinutes,
    IReadOnlyList<GenreDto> Genres,
    IReadOnlyList<string> CountryCodes,
    IReadOnlyList<string> LanguageCodes,
    IReadOnlyList<CreditDto> Directors,
    IReadOnlyList<CreditDto> Cast,
    IReadOnlyList<CreditDto> Crew,
    ImdbRatingDto? Imdb)
{
    public static readonly TitleDetailsDto Empty = new(null, null, [], [], [], [], [], [], null);
}

/// <summary>
/// Cinelog daxili statistikası. Distribution: 10 xana, 0.5-dən 5-ə qədər hər yarım ulduz üçün qiymət sayı.
/// </summary>
public sealed record TitleStatsDto(decimal? AverageRating, int RatingCount, int WatchedCount, IReadOnlyList<int> Distribution);

/// <summary>Film səhifəsindəki rəy. Spoiler mətni də gəlir — onu bulanıq göstərmək frontend-in işidir.</summary>
public sealed record ReviewDto(Guid LogId, UserSummaryDto User, decimal? Rating, string Review, bool ContainsSpoilers, DateTime CreatedAt);
