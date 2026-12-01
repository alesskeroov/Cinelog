using System.ComponentModel.DataAnnotations;

namespace Cinelog.Infrastructure.Tmdb;

/// <summary>appsettings-dəki "Tmdb" bölməsi.</summary>
public sealed class TmdbOptions
{
    public const string SectionName = "Tmdb";

    /// <summary>Sonu "/" ilə bitməlidir, yoxsa nisbi ünvanlar ("search/multi") səhv birləşir.</summary>
    [Required] public string BaseUrl { get; init; } = "https://api.themoviedb.org/3/";

    /// <summary>TMDB "API Read Access Token" (v4). Kodda/git-də SAXLANMIR — user-secrets.</summary>
    [Required] public string ApiReadToken { get; init; } = null!;
}
