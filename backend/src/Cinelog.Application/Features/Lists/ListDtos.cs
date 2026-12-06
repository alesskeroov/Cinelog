using Cinelog.Application.Common;

namespace Cinelog.Application.Features.Lists;

/// <summary>Redaktordan gələn bir sətir: film və istəyə görə qeyd.</summary>
public sealed record ListItemInput(Guid TitleId, string? Note);

public sealed record CreateListRequest(string Name, string? Description, bool IsPublic, IReadOnlyList<ListItemInput>? Items);

/// <summary>Tam yeniləmə. Version — redaktor açılanda oxunan dəyər; arada dəyişibsə 409.</summary>
public sealed record UpdateListRequest(string Name, string? Description, bool IsPublic, IReadOnlyList<ListItemInput> Items, int Version);

/// <summary>GenreIds — janr süzgəci üçün; WatchedByMe — baxan istifadəçi bu filmi qeyd edibmi ("X-dən Y-ni izləmisən").</summary>
public sealed record ListItemDto(int Position, TitleRefDto Title, string? Note, int[] GenreIds, bool WatchedByMe);

public sealed record ListDetailsDto(
    Guid Id, string Name, string? Description, bool IsPublic, UserSummaryDto Owner, bool IsMine,
    int Version, IReadOnlyList<ListItemDto> Items, DateTime CreatedAt, DateTime UpdatedAt, int LikeCount, bool LikedByMe);

/// <summary>Siyahı kartı: ad, müəllif, film sayı və kollaj üçün ilk 6 poster.</summary>
public sealed record ListSummaryDto(
    Guid Id, string Name, string? Description, bool IsPublic, UserSummaryDto Owner,
    int FilmCount, IReadOnlyList<string> PreviewPosters, DateTime UpdatedAt, int LikeCount);

public sealed record AddListItemRequest(Guid TitleId);

/// <summary>"Siyahıya əlavə et" dialoqu üçün: öz siyahım və bu film orada varmı.</summary>
public sealed record MyListOptionDto(Guid Id, string Name, bool IsPublic, int FilmCount, bool ContainsTitle);
