using Cinelog.Application.Common;

namespace Cinelog.Application.Features.Lists;

/// <summary>Redaktordan gələn bir sətir: film və istəyə görə qeyd.</summary>
public sealed record ListItemInput(Guid TitleId, string? Note);

public sealed record CreateListRequest(string Name, string? Description, bool IsPublic, IReadOnlyList<ListItemInput>? Items);

/// <summary>Tam yeniləmə. Version — redaktor açılanda oxunan dəyər; arada dəyişibsə 409.</summary>
public sealed record UpdateListRequest(string Name, string? Description, bool IsPublic, IReadOnlyList<ListItemInput> Items, int Version);

public sealed record ListItemDto(int Position, TitleRefDto Title, string? Note);

public sealed record ListDetailsDto(
    Guid Id, string Name, string? Description, bool IsPublic, UserSummaryDto Owner, bool IsMine,
    int Version, IReadOnlyList<ListItemDto> Items, DateTime CreatedAt, DateTime UpdatedAt);
