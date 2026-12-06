using Cinelog.Application.Abstractions;
using Cinelog.Application.Common;
using Cinelog.Application.Common.Exceptions;
using Cinelog.Domain.Common;
using Cinelog.Domain.Entities;
using Cinelog.Domain.Enums;
using Microsoft.EntityFrameworkCore;

namespace Cinelog.Application.Features.Admin;

/// <summary>Admin panel: şikayətlər və ban. Yalnız [Authorize(Roles = "Admin")] controller-dən çağırılır.</summary>
public sealed class AdminService(IAppDbContext db, ICurrentUser currentUser, IChatNotifier notifier, TimeProvider time)
{
    public const int PageSize = 20;
    public const int EvidenceLimit = 20;
    private const int NotePreviewLength = 120;
    private static readonly int?[] AllowedBanDays = [1, 7, 30, null];

    private DateTime Now => time.GetUtcNow().UtcDateTime;

    public async Task<AdminReportListDto> ListReportsAsync(ReportStatus status, int page, CancellationToken ct)
    {
        page = Math.Max(1, page);
        var query = db.Reports.AsNoTracking().Where(r => r.Status == status);
        var total = await query.CountAsync(ct);
        var reports = await query.OrderByDescending(r => r.CreatedAt).Skip((page - 1) * PageSize).Take(PageSize).ToListAsync(ct);
        return new AdminReportListDto(await ToRowsAsync(reports, ct), total);
    }

    public async Task<AdminReportDetailDto> GetReportAsync(Guid id, CancellationToken ct)
    {
        var r = await db.Reports.AsNoTracking().FirstOrDefaultAsync(x => x.Id == id, ct)
            ?? throw new NotFoundException("Şikayət tapılmadı.");
        var users = await UsersByIdAsync([r.ReporterId, r.ReportedUserId, .. r.ClosedById is { } c ? new[] { c } : []], ct);

        // Məxfilik: yalnız şikayət olunanın həmin söhbətdəki mesajları, qarşı tərəfinki heç vaxt
        IReadOnlyList<AdminEvidenceMessageDto> messages = [];
        var conversation = r.ConversationId is { } cid
            ? await db.Conversations.AsNoTracking().FirstOrDefaultAsync(c => c.Id == cid, ct)
            : null;
        if (conversation is not null && r.IsEvidenceConversation(conversation))
        {
            var conversationId = conversation.Id;
            messages = await db.Messages.AsNoTracking()
                .Where(m => m.ConversationId == conversationId && m.SenderId == r.ReportedUserId)
                .OrderByDescending(m => m.SentAt)
                .Take(EvidenceLimit)
                .Select(m => new AdminEvidenceMessageDto(
                    m.SentAt, m.DeletedAt == null ? m.Body : null, m.Title != null ? m.Title.Name : null,
                    m.DeletedAt != null, m.IsHidden, m.EditedAt))
                .ToListAsync(ct);
        }

        var reported = users[r.ReportedUserId];
        return new AdminReportDetailDto(
            r.Id, Summary(users[r.ReporterId]), Summary(reported), reported.IsBanned(Now), r.Reason, r.Note,
            r.ConversationId, r.CreatedAt, r.Status, r.ClosedAt,
            r.ClosedById is { } closer && users.TryGetValue(closer, out var admin) ? admin.UserName : null,
            r.AdminNote, messages);
    }

    public async Task CloseReportAsync(Guid id, string? note, CancellationToken ct)
    {
        var report = await db.Reports.FirstOrDefaultAsync(r => r.Id == id, ct)
            ?? throw new NotFoundException("Şikayət tapılmadı.");
        report.Close(currentUser.RequiredId, note, Now);
        await db.SaveChangesAsync(ct);
    }

    public async Task<IReadOnlyList<AdminUserRowDto>> SearchUsersAsync(string? q, CancellationToken ct)
    {
        var query = db.Users.AsNoTracking();
        var lower = q?.Trim().ToLowerInvariant();
        if (!string.IsNullOrEmpty(lower))
            query = query.Where(u => u.UserName.ToLower().Contains(lower)
                || u.DisplayName.ToLower().Contains(lower)
                || u.Email.ToLower().Contains(lower));

        var users = await query.OrderByDescending(u => u.CreatedAt).Take(PageSize).ToListAsync(ct);
        return users.Select(u => new AdminUserRowDto(u.UserName, u.DisplayName, u.Email, u.AvatarUrl, u.Role.ToString(), u.IsBanned(Now), u.CreatedAt)).ToList();
    }

    public async Task<AdminUserDetailDto> GetUserAsync(string userName, CancellationToken ct)
    {
        var user = await FindUserAsync(userName, ct, tracking: false);
        var bannedBy = user.BannedById is { } by
            ? await db.Users.Where(u => u.Id == by).Select(u => u.UserName).FirstOrDefaultAsync(ct)
            : null;
        var reports = await db.Reports.AsNoTracking()
            .Where(r => r.ReportedUserId == user.Id)
            .OrderByDescending(r => r.CreatedAt)
            .ToListAsync(ct);

        return new AdminUserDetailDto(
            user.UserName, user.DisplayName, user.Email, user.AvatarUrl, user.Role.ToString(), user.CreatedAt, user.IsEmailConfirmed,
            user.IsBanned(Now), user.BannedAt, user.BannedUntil, user.BanReason, bannedBy,
            await ToRowsAsync(reports, ct));
    }

    /// <summary>
    /// Banlayır: sessiyalar (refresh token-lər) ləğv olunur, ona qarşı açıq şikayətlər bağlanır,
    /// açıq real-time bağlantıya "sessionEnded" gedir. Açıq access token ən çox 15 dəq yaşayır.
    /// </summary>
    public async Task BanAsync(string userName, BanRequest request, CancellationToken ct)
    {
        if (!AllowedBanDays.Contains(request.Days))
            throw new DomainException("Ban müddəti 1, 7, 30 gün və ya daimi ola bilər.");

        var admin = currentUser.RequiredId;
        var user = await FindUserAsync(userName, ct, tracking: true);
        if (user.Id == admin) throw new DomainException("Özünü banlamaq olmaz.");
        if (user.Role == UserRole.Admin) throw new DomainException("Admini banlamaq olmaz.");

        var now = Now;
        user.Ban(admin, request.Reason, request.Days is { } days ? now.AddDays(days) : null, now);

        var openReports = await db.Reports.Where(r => r.ReportedUserId == user.Id && r.Status == ReportStatus.Open).ToListAsync(ct);
        foreach (var report in openReports)
            report.Close(admin, $"Banlandı: {user.BanReason}", now);

        await db.SaveChangesAsync(ct);
        await db.RefreshTokens
            .Where(t => t.UserId == user.Id && t.RevokedAt == null)
            .ExecuteUpdateAsync(s => s.SetProperty(t => t.RevokedAt, now), ct);
        await notifier.SessionEndedAsync(user.Id, ct);
    }

    public async Task UnbanAsync(string userName, CancellationToken ct)
    {
        var user = await FindUserAsync(userName, ct, tracking: true);
        user.Unban();
        await db.SaveChangesAsync(ct);
    }

    private async Task<User> FindUserAsync(string userName, CancellationToken ct, bool tracking)
    {
        var query = tracking ? db.Users : db.Users.AsNoTracking();
        return await query.FirstOrDefaultAsync(u => u.UserName == userName, ct)
            ?? throw new NotFoundException("İstifadəçi tapılmadı.");
    }

    private async Task<Dictionary<Guid, User>> UsersByIdAsync(IEnumerable<Guid> ids, CancellationToken ct)
    {
        var list = ids.Distinct().ToList();
        return await db.Users.AsNoTracking().Where(u => list.Contains(u.Id)).ToDictionaryAsync(u => u.Id, ct);
    }

    private async Task<IReadOnlyList<AdminReportRowDto>> ToRowsAsync(IReadOnlyList<Report> reports, CancellationToken ct)
    {
        if (reports.Count == 0) return [];
        var users = await UsersByIdAsync(reports.SelectMany(r => new[] { r.ReporterId, r.ReportedUserId }), ct);
        var reportedIds = reports.Select(r => r.ReportedUserId).Distinct().ToList();
        var openCounts = await db.Reports.AsNoTracking()
            .Where(r => r.Status == ReportStatus.Open && reportedIds.Contains(r.ReportedUserId))
            .GroupBy(r => r.ReportedUserId)
            .Select(g => new { g.Key, Count = g.Count() })
            .ToDictionaryAsync(x => x.Key, x => x.Count, ct);

        return reports.Select(r =>
        {
            var reported = users[r.ReportedUserId];
            var preview = r.Note is { Length: > NotePreviewLength } n ? n[..NotePreviewLength] + "…" : r.Note;
            return new AdminReportRowDto(
                r.Id, Summary(users[r.ReporterId]), Summary(reported), reported.IsBanned(Now),
                openCounts.GetValueOrDefault(r.ReportedUserId), r.Reason, preview, r.CreatedAt, r.Status);
        }).ToList();
    }

    private static UserSummaryDto Summary(User u) => new(u.UserName, u.DisplayName, u.AvatarUrl);
}
