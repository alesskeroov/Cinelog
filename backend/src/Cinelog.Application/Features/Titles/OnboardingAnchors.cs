using Cinelog.Domain.Enums;

namespace Cinelog.Application.Features.Titles;

/// <summary>
/// Onboarding-in sabit hissəsi: hamının tanıdığı, amma zövqə görə fikirlərin ayrıldığı başlıqlar.
/// Bu siyahı dəyişmir ki, müxtəlif vaxtda qeydiyyatdan keçənlər eyni başlıqları qiymətləndirsin
/// və aralarında ortaq reytinq yaransın. Sıra = onboarding-dəki sıra (film, serial qarışıq).
/// </summary>
public static class OnboardingAnchors
{
    public static readonly IReadOnlyList<(MediaType MediaType, int TmdbId)> All =
    [
        (MediaType.Movie, 27205),    // Inception
        (MediaType.TvShow, 1396),    // Breaking Bad
        (MediaType.Movie, 597),      // Titanic
        (MediaType.Movie, 129),      // Spirited Away
        (MediaType.TvShow, 1668),    // Friends
        (MediaType.Movie, 680),      // Pulp Fiction
        (MediaType.Movie, 496243),   // Parasite
        (MediaType.TvShow, 1399),    // Game of Thrones
        (MediaType.Movie, 313369),   // La La Land
        (MediaType.Movie, 299534),   // Avengers: Endgame
        (MediaType.TvShow, 1429),    // Attack on Titan
        (MediaType.Movie, 475557),   // Joker
    ];
}
