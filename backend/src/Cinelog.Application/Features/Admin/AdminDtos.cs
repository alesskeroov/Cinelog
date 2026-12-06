using Cinelog.Application.Common;
using Cinelog.Domain.Enums;

namespace Cinelog.Application.Features.Admin;

public sealed record AdminReportRowDto(
    Guid Id, UserSummaryDto Reporter, UserSummaryDto Reported, bool ReportedIsBanned, int ReportedOpenCount,
    ReportReason Reason, string? NotePreview, DateTime CreatedAt, ReportStatus Status);

/// <summary>Şikayətlər səhifəsi. Total: menyudakı sayğac və səhifə nömrələri üçün.</summary>
public sealed record AdminReportListDto(IReadOnlyList<AdminReportRowDto> Items, int Total);

/// <summary>Şikayət olunanın mesajı (sübut). Body: silinmiş mesajda boş; TitleName: film mesajında.</summary>
public sealed record AdminEvidenceMessageDto(DateTime SentAt, string? Body, string? TitleName, bool IsDeleted, bool IsHidden, DateTime? EditedAt);

public sealed record AdminReportDetailDto(
    Guid Id, UserSummaryDto Reporter, UserSummaryDto Reported, bool ReportedIsBanned, ReportReason Reason, string? Note,
    Guid? ConversationId, DateTime CreatedAt, ReportStatus Status, DateTime? ClosedAt, string? ClosedByUserName, string? AdminNote,
    IReadOnlyList<AdminEvidenceMessageDto> Messages);

public sealed record AdminUserRowDto(string UserName, string DisplayName, string Email, string? AvatarUrl, string Role, bool IsBanned, DateTime CreatedAt);

public sealed record AdminUserDetailDto(
    string UserName, string DisplayName, string Email, string? AvatarUrl, string Role, DateTime CreatedAt, bool EmailConfirmed,
    bool IsBanned, DateTime? BannedAt, DateTime? BannedUntil, string? BanReason, string? BannedByUserName,
    IReadOnlyList<AdminReportRowDto> Reports);

public sealed record CloseReportRequest(string? Note);

/// <summary>Days: 1, 7, 30 və ya null (daimi).</summary>
public sealed record BanRequest(int? Days, string Reason);
