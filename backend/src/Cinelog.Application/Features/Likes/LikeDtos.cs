using Cinelog.Application.Common;

namespace Cinelog.Application.Features.Likes;

public sealed record LikeStatusDto(bool Liked);

/// <summary>Profildəki "Bəyəndikləri" tabının bir filmi.</summary>
public sealed record LikedTitleDto(TitleRefDto Title, DateTime LikedAt);
