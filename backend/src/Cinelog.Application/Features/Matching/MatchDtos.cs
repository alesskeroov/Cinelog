using Cinelog.Application.Common;

namespace Cinelog.Application.Features.Matching;

/// <summary>"Səninlə uyğun gələnlər" kartı. Look: banner, rəng, sevimli janrlar; Favorites: sevimli filmlər.</summary>
public sealed record MatchDto(UserSummaryDto User, int Percent, int SharedCount, IReadOnlyList<TitleRefDto> Shared,
    string? Bio = null, int RatedCount = 0, int Followers = 0,
    ProfileLookDto? Look = null, IReadOnlyList<TitleRefDto>? Favorites = null);

/// <summary>Uyğunluq qaydaları (spec 5.1).</summary>
public static class MatchingRules
{
    /// <summary>Faiz yalnız ən azı bu qədər ortaq reytinqli film olanda göstərilir.</summary>
    public const int MinSharedTitles = 5;
}

/// <summary>IMemoryCache açarları: LogService qeyd dəyişəndə öz uyğunluq siyahısını təmizləyir.</summary>
public static class MatchCacheKeys
{
    public static string For(Guid userId) => $"matches:{userId}";
}
