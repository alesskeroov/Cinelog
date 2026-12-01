using Cinelog.Domain.Enums;

namespace Cinelog.Application.Abstractions;

/// <summary>Axtarış nəticəsindəki və ya populyar siyahıdakı qısa başlıq.</summary>
public sealed record TmdbSearchItem(int TmdbId, MediaType MediaType, string Name, int? ReleaseYear, string? PosterPath, string? Overview);

/// <summary>Bir başlığın tam məlumatı (bazaya yazmaq üçün).</summary>
public sealed record TmdbTitleDetails(
    int TmdbId, MediaType MediaType, string Name, string? OriginalName, string? Overview,
    int? ReleaseYear, string? PosterPath, string? BackdropPath, string? OriginalLanguage, bool IsAnime);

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
}
