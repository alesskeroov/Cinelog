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

/// <summary>Film səhifəsindəki rəy. Spoiler mətni də gəlir — onu bulanıq göstərmək frontend-in işidir.</summary>
public sealed record ReviewDto(Guid LogId, UserSummaryDto User, decimal? Rating, string Review, bool ContainsSpoilers, DateTime CreatedAt);
