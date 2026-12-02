namespace Cinelog.Application.Abstractions;

/// <summary>IMDb reytinqi: 10 üzərindən qiymət və səs sayı.</summary>
public sealed record ImdbRating(decimal Rating, int Votes);

/// <summary>
/// IMDb reytinqini gətirir. TMDB IMDb reytinqini vermir (yalnız imdb_id), ona görə ayrıca mənbə lazımdır.
/// Həyata keçirən: Infrastructure/Imdb/OmdbClient (OMDb API).
/// Reytinq "olsa yaxşıdır" məlumatıdır: açar yoxdursa, xəta olarsa və ya tapılmazsa null qaytarır, istisna atmır.
/// </summary>
public interface IImdbRatingClient
{
    Task<ImdbRating?> GetRatingAsync(string imdbId, CancellationToken ct);
}
