using Cinelog.Application.Common;

namespace Cinelog.Application.Features.Comments;

public sealed record CreateCommentRequest(string Body);

/// <summary>CanDelete: şərhin müəllifi və ya rəyin/siyahının sahibi silə bilər.</summary>
public sealed record CommentDto(Guid Id, UserSummaryDto User, string Body, DateTime CreatedAt, bool CanDelete);
