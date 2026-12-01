using Cinelog.Domain.Entities;
using Cinelog.Domain.Enums;

namespace Cinelog.Application.Features.Logs;

/// <summary>Yeni qeyd. Tarix və reytinq ixtiyaridir (başlanğıc qiymətləndirmədə tarix bilinmir).</summary>
public sealed record CreateLogRequest(
    Guid TitleId, DateOnly? WatchedOn, decimal? Rating, string? Review, bool ContainsSpoilers, bool IsRewatch);

public sealed record UpdateLogRequest(
    DateOnly? WatchedOn, decimal? Rating, string? Review, bool ContainsSpoilers, bool IsRewatch);

public sealed record LogDto(
    Guid Id, Guid TitleId, DateOnly? WatchedOn, decimal? Rating, string? Review,
    bool ContainsSpoilers, bool IsRewatch, DateTime CreatedAt, DateTime UpdatedAt)
{
    public static LogDto From(LogEntry l) => new(
        l.Id, l.TitleId, l.WatchedOn, l.Rating, l.Review, l.ContainsSpoilers, l.IsRewatch, l.CreatedAt, l.UpdatedAt);
}

/// <summary>
/// Öz qeydin + başlığın TMDB açarı. Frontend (onboarding) TMDB Id-si ilə gələn kartları
/// bu sahələr vasitəsilə qeydlərlə uyğunlaşdırır.
/// </summary>
public sealed record MyLogDto(
    Guid Id, Guid TitleId, int? TmdbId, MediaType MediaType, DateOnly? WatchedOn, decimal? Rating, string? Review,
    bool ContainsSpoilers, bool IsRewatch, DateTime CreatedAt, DateTime UpdatedAt);
