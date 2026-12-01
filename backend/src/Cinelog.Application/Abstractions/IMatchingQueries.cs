namespace Cinelog.Application.Abstractions;

public sealed record MatchRow(Guid UserId, int Percent, int SharedCount);
public sealed record PairRow(int SharedCount, int? Percent);
public sealed record SharedTitleRow(
    Guid OtherUserId, Guid TitleId, int? TmdbId, string MediaType, string Name, string? PosterPath, int? ReleaseYear,
    decimal MyRating, decimal TheirRating);

/// <summary>
/// Uyğunluq hesablamaları (SQL). Həyata keçirən: Infrastructure/Matching/MatchingQueries.
/// Qayda: hər istifadəçi və film üçün ƏN SON reytinqli qeyd sayılır;
/// faiz = ortalama(1 − |r1 − r2| / 4.5) × 100.
/// </summary>
public interface IMatchingQueries
{
    /// <summary>Ən uyğun istifadəçilər (gizlilər istisna), faizə görə azalan.</summary>
    Task<IReadOnlyList<MatchRow>> FindMatchesAsync(Guid me, int minShared, int take, CancellationToken ct);

    /// <summary>İki nəfər arasında: ortaq reytinqli filmlərin sayı və faiz (ortaq film yoxdursa null).</summary>
    Task<PairRow> GetPairAsync(Guid me, Guid other, CancellationToken ct);

    /// <summary>Ortaq filmlər: hər iki tərəfin ən çox bəyəndikləri əvvəldə.</summary>
    Task<IReadOnlyList<SharedTitleRow>> GetSharedTitlesAsync(Guid me, IReadOnlyCollection<Guid> others, int perUser, CancellationToken ct);
}
