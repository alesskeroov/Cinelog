using Cinelog.Domain.Enums;

namespace Cinelog.Application.Common;

/// <summary>Başqa istifadəçi haqqında qısa məlumat (kartlarda, rəylərdə).</summary>
public sealed record UserSummaryDto(string UserName, string DisplayName, string? AvatarUrl);

/// <summary>Bazadakı başlığa qısa istinad (plakat + ad).</summary>
public sealed record TitleRefDto(Guid Id, int? TmdbId, MediaType MediaType, string Name, string? PosterPath, int? ReleaseYear);
