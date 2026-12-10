using Cinelog.Application.Common;
using Cinelog.Domain.Enums;

namespace Cinelog.Application.Features.Users;

/// <summary>
/// Profil. Match və IsFollowing yalnız daxil olmuş istifadəçi BAŞQASININ profilinə baxanda doludur;
/// IsDiscoverable, Email və Gender yalnız öz profilində (başqasının şəxsi məlumatı göstərilmir).
/// </summary>
public sealed record ProfileDto(
    string UserName, string DisplayName, string? Bio, string? AvatarUrl,
    int RatedCount, int Followers, int Following,
    IReadOnlyList<TitleRefDto> Favorites,
    bool IsMe, bool? IsDiscoverable, bool? IsFollowing, ProfileMatchDto? Match,
    bool? FollowsYou = null, bool? CanMessage = null, Guid? ConversationId = null,
    string? Link = null, int ThisYearCount = 0, ProfileLookDto? Look = null,
    string? Email = null, Gender? Gender = null, int ListCount = 0,
    string? PendingEmail = null, bool? HasPassword = null);

/// <summary>Percent: ortaq reytinqli film 5-dən azdırsa null ("Hələ az ortaq film var").</summary>
public sealed record ProfileMatchDto(int? Percent, int SharedCount, IReadOnlyList<SharedTitleDto> Shared);

public sealed record SharedTitleDto(TitleRefDto Title, decimal MyRating, decimal TheirRating);

/// <summary>
/// Profildəki filmlərin sıralaması (Letterboxd-dakı kimi):
/// əlavə olunma tarixi (yeni/köhnə), istifadəçinin qiyməti (yüksək/aşağı), çıxış ili (yeni/köhnə), ad (A–Z).
/// </summary>
public enum RatingsSort { Recent, Oldest, RatingHigh, RatingLow, ReleaseNewest, ReleaseOldest, Name }

/// <summary>Profildəki film: hər başlıq üçün son qeyd.</summary>
public sealed record RatedTitleDto(TitleRefDto Title, decimal? Rating, string? Review, bool ContainsSpoilers, DateTime LoggedAt,
    bool Liked = false);

/// <summary>İstifadəçi axtarışının nəticəsi. Percent: ortaq film 5-dən azdırsa null.</summary>
public sealed record UserSearchResultDto(UserSummaryDto User, int? Percent, int SharedCount,
    string? Bio = null, int RatedCount = 0, int Followers = 0,
    ProfileLookDto? Look = null, IReadOnlyList<TitleRefDto>? Favorites = null);

/// <summary>İzləyici / izlənilən siyahısındakı istifadəçi. IsFollowing: baxan şəxs onu izləyirmi (qonaq və özü üçün null).</summary>
/// <summary>Şəbəkə cədvəli üçün: izlədiyi film, siyahı (açıq), bəyəndiyi film sayı, izləyici/izlədiyi.</summary>
public sealed record FollowUserDto(UserSummaryDto User, string? Bio, bool? IsFollowing,
    int WatchedCount = 0, int ListCount = 0, int LikeCount = 0, int Followers = 0, int Following = 0);

/// <summary>Profildəki "Rəylər" tabı.</summary>
public sealed record UserReviewDto(Guid LogId, TitleRefDto Title, decimal? Rating, string Review, bool ContainsSpoilers, DateTime CreatedAt,
    int LikeCount, bool LikedByMe);

/// <summary>Ayarlardakı "Bloklananlar" siyahısı.</summary>
/// <summary>Gündəlik sətri: tarixli bir izləmə (rəy varsa HasReview, rəy səhifəsinə keçid üçün).</summary>
public sealed record DiaryEntryDto(Guid LogId, TitleRefDto Title, DateOnly WatchedOn, decimal? Rating, bool IsRewatch, bool HasReview,
    bool Liked = false);

/// <summary>
/// Profil statistikası. Başlıq sayları təkrarsızdır (eyni film iki dəfə izlənsə 1 sayılır);
/// ByYear izləmə ilinə görədir (tarix yoxdursa qeydin yaradılma ili). RatingDistribution: 0.5…5 üçün 10 xana.
/// </summary>
public sealed record UserStatsDto(
    int TitleCount, int LogCount, int ReviewCount, int RewatchCount, int TitleLikeCount, int ThisYearCount,
    decimal? AverageRating, IReadOnlyList<int> RatingDistribution,
    IReadOnlyList<StatCountDto> ByYear, IReadOnlyList<StatCountDto> ByDecade,
    IReadOnlyList<StatCountDto> TopGenres, IReadOnlyList<MediaTypeCountDto> ByType);

/// <summary>Key: il, onillik (1990) və ya TMDB janr id-si.</summary>
public sealed record StatCountDto(int Key, int Count);

/// <summary>Anime ayrıca sayılır (MediaType-dan asılı olmayaraq).</summary>
public sealed record MediaTypeCountDto(string Type, int Count);

public sealed record UserNameDto(string UserName);

public sealed record BlockedUserDto(UserSummaryDto User, DateTime BlockedAt);

/// <summary>Yeni profil şəklinin ünvanı.</summary>
public sealed record AvatarDto(string? AvatarUrl);

/// <summary>Gender: null = "Göstərmək istəmirəm".</summary>
/// <summary>UserName — yeni istifadəçi adı (dəyişməyibsə köhnəsi). Ayrıca görünən ad yoxdur.</summary>
public sealed record UpdateProfileRequest(string UserName, string? Bio, string? Link, Gender? Gender = null);

public sealed record ChangePasswordRequest(string CurrentPassword, string NewPassword);

public sealed record SetFavoritesRequest(IReadOnlyList<Guid> TitleIds);

public sealed record UpdateSettingsRequest(bool IsDiscoverable);

/// <summary>Banner filmi (qeyd etdiyin filmlərdən biri; null = banner yoxdur) və profil rəngi (null = standart).</summary>
public sealed record UpdateAppearanceRequest(Guid? BannerTitleId, string? AccentColor);
