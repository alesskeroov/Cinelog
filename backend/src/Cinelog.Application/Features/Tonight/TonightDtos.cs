using Cinelog.Domain.Enums;

namespace Cinelog.Application.Features.Tonight;

/// <summary>Çarxın növ filtri. Anime ayrıca növdür: "Film" və "Serial" animeni daxil etmir.</summary>
public enum TonightType { All, Movie, Tv, Anime }

/// <summary>Reytinq filtrinin mənbəyi: IMDb (10 üzərindən) və ya Cinelog istifadəçilərinin ortalaması (5 ulduz).</summary>
public enum TonightRatingSource { Imdb, Cinelog }

/// <summary>
/// <see cref="MinRating"/> yalnız <see cref="RatingSource"/> ilə birlikdə verilir.
/// <see cref="Exclude"/>: "Yeni çarx" üçün artıq göstərilmiş filmlər — "Movie:603" / "TvShow:1396" (TMDB) və ya başlığın Guid-i.
/// </summary>
public sealed record TonightRequest(
    TonightType Type, int? Genre, int? Decade,
    TonightRatingSource? RatingSource = null, decimal? MinRating = null,
    IReadOnlyList<string>? Exclude = null);

/// <summary>
/// Çarxdakı bir film. Watchlist və uyğunluq pilləsində film bazadadır (<see cref="TitleId"/> dolu);
/// populyar pillədə yalnız <see cref="TmdbId"/> var — frontend onu açanda bazaya gətirir.
/// <see cref="Source"/>: bu filmin gəldiyi pillə (çarx bir neçə pillədən doldurulur).
/// </summary>
public sealed record TonightCandidateDto(
    Guid? TitleId, int? TmdbId, MediaType MediaType, bool IsAnime, string Name,
    int? ReleaseYear, string? PosterPath, int[] GenreIds, string Source,
    int? MatchPercent = null, int? LikedByCount = null);

/// <summary>Source: "watchlist" | "matches" | "popular" | "community" | "none" (heç bir pillədə 2 film yoxdur).</summary>
public sealed record TonightDto(string Source, IReadOnlyList<TonightCandidateDto> Items);

public static class TonightSources
{
    public const string Watchlist = "watchlist";
    public const string Matches = "matches";
    public const string Popular = "popular";
    /// <summary>Cinelog reytinq filtrində populyar pillənin yerinə: Cinelog-da yüksək qiymətli filmlər.</summary>
    public const string Community = "community";
    public const string None = "none";
}

public static class TonightRules
{
    /// <summary>Çarxda ən çox dilim (adlar oxunsun).</summary>
    public const int MaxItems = 12;
    /// <summary>Pillə yalnız bu qədər film tapanda işlədilir — 1 filmlik çarx mənasızdır.</summary>
    public const int MinItems = 2;
    /// <summary>Uyğunluq pilləsində nəzərə alınan ən uyğun istifadəçi sayı.</summary>
    public const int MatchUsers = 20;
    /// <summary>Uyğunluq pilləsində ən çox bəyənilən bu qədər filmdən təsadüfi seçilir.</summary>
    public const int MatchPool = 30;
    public const decimal LikedRating = 4m;
    /// <summary>IMDb filtrində bir sorğuda yoxlanan ən çox film (TMDB + OMDb çağırışı, 24 saat keşli).</summary>
    public const int ImdbLookups = 36;
    /// <summary>"Yeni çarx"da göndərilə bilən ən çox istisna (URL çox uzanmasın).</summary>
    public const int MaxExclude = 200;
    /// <summary>Populyar pillədə istisnalardan sonra film çatmayanda TMDB-nin ən çox bu qədər səhifəsinə baxılır.</summary>
    public const int PopularPages = 5;
}
