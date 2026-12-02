namespace Cinelog.Infrastructure.Imdb;

/// <summary>appsettings-dəki "Omdb" bölməsi.</summary>
public sealed class OmdbOptions
{
    public const string SectionName = "Omdb";

    public string BaseUrl { get; init; } = "https://www.omdbapi.com/";

    /// <summary>
    /// OMDb API açarı (omdbapi.com/apikey.aspx, pulsuz: gündə 1000 sorğu). Kodda/git-də SAXLANMIR — user-secrets.
    /// Boşdursa tətbiq yenə açılır, sadəcə IMDb reytinqi göstərilmir (TMDB-dən fərqli olaraq məcburi deyil).
    /// </summary>
    public string? ApiKey { get; init; }
}
