using Cinelog.Domain.Common;
using Cinelog.Domain.Enums;

namespace Cinelog.Domain.Entities;

/// <summary>
/// Film, serial və ya anime. TMDB-dən gələnlərin TmdbId-si var;
/// əl ilə əlavə olunan Azərbaycan filmlərinin TmdbId-si boş ola bilər.
/// </summary>
public sealed class Title : Entity
{
    public const int NameMaxLength = 300;
    public const int OverviewMaxLength = 4000;

    private Title() { } // EF Core üçün

    public int? TmdbId { get; private set; }
    public MediaType MediaType { get; private set; }
    public string Name { get; private set; } = null!;
    public string? NameAz { get; private set; }
    public string? OriginalName { get; private set; }
    public string? Overview { get; private set; }
    public int? ReleaseYear { get; private set; }
    public string? PosterPath { get; private set; }
    public string? BackdropPath { get; private set; }
    public string? OriginalLanguage { get; private set; }
    public bool IsAzerbaijani { get; private set; }
    public bool IsAnime { get; private set; }

    /// <summary>TMDB janr Id-ləri (PostgreSQL integer[]). İstifadəçinin sevdiyi janrları hesablamaq üçün.</summary>
    public int[] GenreIds { get; private set; } = [];
    public DateTime CreatedAt { get; private set; }
    public DateTime UpdatedAt { get; private set; }

    /// <summary>TMDB-dən gələn başlığı bazaya yazmaq üçün.</summary>
    public static Title FromTmdb(
        int tmdbId, MediaType mediaType, string name, string? originalName, string? overview,
        int? releaseYear, string? posterPath, string? backdropPath, string? originalLanguage,
        bool isAnime, DateTime now, IReadOnlyList<int>? genreIds = null)
    {
        var title = new Title { TmdbId = tmdbId, MediaType = mediaType, CreatedAt = now, GenreIds = genreIds?.Distinct().ToArray() ?? [] };
        title.UpdateDetails(name, originalName, overview, releaseYear, posterPath, backdropPath, originalLanguage, isAnime, now);
        title.IsAzerbaijani = originalLanguage == "az";
        return title;
    }

    /// <summary>TMDB-də olmayan Azərbaycan filmini admin əl ilə əlavə edir.</summary>
    public static Title CreateAzerbaijani(
        MediaType mediaType, string name, string? nameAz, string? overview,
        int? releaseYear, string? posterPath, DateTime now)
    {
        var title = new Title
        {
            MediaType = mediaType,
            NameAz = nameAz,
            IsAzerbaijani = true,
            OriginalLanguage = "az",
            CreatedAt = now
        };
        title.UpdateDetails(name, null, overview, releaseYear, posterPath, null, "az", false, now);
        return title;
    }

    public void UpdateDetails(
        string name, string? originalName, string? overview, int? releaseYear,
        string? posterPath, string? backdropPath, string? originalLanguage, bool isAnime, DateTime now)
    {
        if (string.IsNullOrWhiteSpace(name))
            throw new DomainException("Başlığın adı boş ola bilməz.");

        Name = Truncate(name.Trim(), NameMaxLength);
        OriginalName = originalName is null ? null : Truncate(originalName, NameMaxLength);
        Overview = overview is null ? null : Truncate(overview, OverviewMaxLength);
        ReleaseYear = releaseYear;
        PosterPath = posterPath;
        BackdropPath = backdropPath;
        OriginalLanguage = originalLanguage;
        IsAnime = isAnime;
        UpdatedAt = now;
    }

    /// <summary>Janrları yeniləyir (köhnə başlıqlar üçün sonradan doldurulur).</summary>
    public void SetGenres(IEnumerable<int> genreIds) => GenreIds = genreIds.Distinct().ToArray();

    public void SetAzerbaijaniName(string? nameAz) => NameAz = string.IsNullOrWhiteSpace(nameAz) ? null : nameAz.Trim();

    private static string Truncate(string value, int max) => value.Length <= max ? value : value[..max];
}
