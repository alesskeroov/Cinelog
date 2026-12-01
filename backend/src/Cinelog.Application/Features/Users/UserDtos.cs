using Cinelog.Application.Common;

namespace Cinelog.Application.Features.Users;

/// <summary>
/// Profil. Match və IsFollowing yalnız daxil olmuş istifadəçi BAŞQASININ profilinə baxanda doludur;
/// IsDiscoverable yalnız öz profilində (başqasının gizlilik ayarı göstərilmir).
/// </summary>
public sealed record ProfileDto(
    string UserName, string DisplayName, string? Bio, string? AvatarUrl,
    int RatedCount, int Followers, int Following,
    IReadOnlyList<TitleRefDto> Favorites,
    bool IsMe, bool? IsDiscoverable, bool? IsFollowing, ProfileMatchDto? Match,
    bool? FollowsYou = null, bool? CanMessage = null, Guid? ConversationId = null);

/// <summary>Percent: ortaq reytinqli film 5-dən azdırsa null ("Hələ az ortaq film var").</summary>
public sealed record ProfileMatchDto(int? Percent, int SharedCount, IReadOnlyList<SharedTitleDto> Shared);

public sealed record SharedTitleDto(TitleRefDto Title, decimal MyRating, decimal TheirRating);

/// <summary>Profildəki film: hər başlıq üçün son qeyd.</summary>
public sealed record RatedTitleDto(TitleRefDto Title, decimal? Rating, string? Review, bool ContainsSpoilers, DateTime LoggedAt);

/// <summary>İstifadəçi axtarışının nəticəsi. Percent: ortaq film 5-dən azdırsa null.</summary>
public sealed record UserSearchResultDto(UserSummaryDto User, int? Percent, int SharedCount);

public sealed record SetFavoritesRequest(IReadOnlyList<Guid> TitleIds);

public sealed record UpdateSettingsRequest(bool IsDiscoverable);
