using Cinelog.Domain.Enums;

namespace Cinelog.Application.Abstractions;

/// <summary>Axtarış nəticəsindəki və ya populyar siyahıdakı qısa başlıq.</summary>
/// <remarks>VoteAverage: TMDB istifadəçilərinin orta qiyməti (0–10), siyahılarda göstərmək üçün.</remarks>
public sealed record TmdbSearchItem(
    int TmdbId, MediaType MediaType, string Name, int? ReleaseYear, string? PosterPath, string? Overview,
    decimal? VoteAverage = null);

/// <summary>TMDB "discover" sıralaması.</summary>
public enum TmdbDiscoverSort { Popular, Rating, Newest }

/// <summary>
/// Kateqoriya üzrə gəzinti (TMDB discover). Year və Decade eyni anda verilmir (validator yoxlayır).
/// ReleasedBefore: "ən yeni" sıralamada hələ çıxmamış filmlər düşməsin deyə bu günün tarixi.
/// </summary>
public sealed record TmdbDiscoverQuery(
    MediaType MediaType, int? GenreId, int? Year, int? Decade, decimal? MinRating,
    TmdbDiscoverSort Sort, int Page, DateOnly ReleasedBefore);

/// <summary>Səhifələnmiş TMDB nəticəsi.</summary>
public sealed record TmdbPage(IReadOnlyList<TmdbSearchItem> Items, int Page, int TotalPages);

/// <summary>Bir başlığın tam məlumatı (bazaya yazmaq üçün).</summary>
public sealed record TmdbTitleDetails(
    int TmdbId, MediaType MediaType, string Name, string? OriginalName, string? Overview,
    int? ReleaseYear, string? PosterPath, string? BackdropPath, string? OriginalLanguage, bool IsAnime,
    IReadOnlyList<int>? GenreIds = null);

/// <summary>TMDB janrı. Id ilə gəlir ki, frontend adı Azərbaycan dilinə çevirə bilsin.</summary>
public sealed record TmdbGenre(int Id, string Name);

/// <summary>Aktyor (Role = personaj) və ya heyət üzvü (Role = vəzifə: Director, Screenplay...).</summary>
public sealed record TmdbCredit(int PersonId, string Name, string? Role, string? ProfilePath);

/// <summary>
/// Film səhifəsi üçün əlavə məlumat: janr, müddət, ölkə, rejissor, aktyorlar.
/// Bazaya yazılmır — tez-tez dəyişə bilər və yalnız səhifə açılanda lazımdır (cache-də saxlanır).
/// Serialda "Directors" = yaradıcılar (created_by), çünki serialın tək rejissoru olmur.
/// </summary>
public sealed record TmdbTitleExtras(
    string? ImdbId,
    int? RuntimeMinutes,
    IReadOnlyList<TmdbGenre> Genres,
    IReadOnlyList<string> CountryCodes,
    IReadOnlyList<string> LanguageCodes,
    IReadOnlyList<TmdbCredit> Directors,
    IReadOnlyList<TmdbCredit> Cast,
    IReadOnlyList<TmdbCredit> Crew);

/// <summary>TMDB cavab vermir (şəbəkə xətası, timeout, 5xx, 429). API qatında 503-ə çevrilir.</summary>
public sealed class TmdbUnavailableException(string message, Exception? inner = null) : Exception(message, inner);

/// <summary>
/// TMDB (The Movie Database) ilə əlaqə müqaviləsi. Həyata keçirən: Infrastructure/Tmdb/TmdbClient.
/// Yalnız film (movie) və serial (tv) qaytarır, anime serial/film içində IsAnime bayrağı ilə gəlir.
/// </summary>
public interface ITmdbClient
{
    Task<IReadOnlyList<TmdbSearchItem>> SearchAsync(string query, CancellationToken ct);

    /// <summary>TMDB-də belə başlıq yoxdursa (404) null.</summary>
    Task<TmdbTitleDetails?> GetDetailsAsync(int tmdbId, MediaType mediaType, CancellationToken ct);

    Task<IReadOnlyList<TmdbSearchItem>> GetPopularAsync(MediaType mediaType, CancellationToken ct);

    /// <summary>Janr, il, minimum reytinq üzrə süzgəc və sıralama.</summary>
    Task<TmdbPage> DiscoverAsync(TmdbDiscoverQuery query, CancellationToken ct);

    /// <summary>Hazırda kinoteatrlarda olan (ən yeni) filmlər.</summary>
    Task<IReadOnlyList<TmdbSearchItem>> GetNowPlayingAsync(CancellationToken ct);

    /// <summary>Janr, müddət, aktyorlar və s. (bir sorğuda: append_to_response). 404 → null.</summary>
    Task<TmdbTitleExtras?> GetExtrasAsync(int tmdbId, MediaType mediaType, CancellationToken ct);
}
