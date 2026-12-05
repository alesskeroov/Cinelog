using Cinelog.Application.Common;

namespace Cinelog.Application.Features.Reviews;

/// <summary>Tək rəy səhifəsi: rəy, onun filmi (fon şəkli ilə), müəllif və bəyənmələr.</summary>
public sealed record ReviewDetailsDto(
    Guid LogId, UserSummaryDto User, TitleRefDto Title, decimal? Rating, string Review, bool ContainsSpoilers,
    bool IsRewatch, DateOnly? WatchedOn, DateTime CreatedAt, DateTime UpdatedAt,
    int LikeCount, bool LikedByMe, bool IsMine);
