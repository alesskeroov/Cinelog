using Cinelog.Application.Abstractions;
using Cinelog.Application.Common;
using Cinelog.Application.Common.Exceptions;
using Cinelog.Application.Features.Users;
using Cinelog.Domain.Entities;
using Cinelog.Domain.Enums;
using Microsoft.EntityFrameworkCore;

namespace Cinelog.Application.Features.Moderation;

public sealed record CreateReportRequest(string UserName, Guid? ConversationId, ReportReason Reason, string? Note);

/// <summary>Blok və şikayət.</summary>
public sealed class ModerationService(IAppDbContext db, ICurrentUser currentUser, TimeProvider time)
{
    private DateTime Now => time.GetUtcNow().UtcDateTime;

    /// <summary>Bloklayır və izləmələri hər iki istiqamətdə silir (təkrar sorğu xəta vermir).</summary>
    public async Task BlockAsync(string userName, CancellationToken ct)
    {
        var me = currentUser.RequiredId;
        var target = await FindAsync(userName, ct);
        if (!await db.Blocks.AnyAsync(b => b.BlockerId == me && b.BlockedId == target, ct))
            db.Blocks.Add(Block.Create(me, target, Now));   // özünü → DomainException → 400
        await db.SaveChangesAsync(ct);
        await db.Follows.Where(f => (f.FollowerId == me && f.FolloweeId == target) || (f.FollowerId == target && f.FolloweeId == me))
            .ExecuteDeleteAsync(ct);
    }

    public async Task UnblockAsync(string userName, CancellationToken ct)
    {
        var me = currentUser.RequiredId;
        var target = await FindAsync(userName, ct);
        await db.Blocks.Where(b => b.BlockerId == me && b.BlockedId == target).ExecuteDeleteAsync(ct);
    }

    /// <summary>Mənim blokladıqlarım (yenidən köhnəyə).</summary>
    public async Task<IReadOnlyList<BlockedUserDto>> ListBlocksAsync(CancellationToken ct)
    {
        var me = currentUser.RequiredId;
        return await db.Blocks.AsNoTracking()
            .Where(b => b.BlockerId == me)
            .OrderByDescending(b => b.CreatedAt)
            .Join(db.Users, b => b.BlockedId, u => u.Id,
                (b, u) => new BlockedUserDto(new UserSummaryDto(u.UserName, u.DisplayName, u.AvatarUrl), b.CreatedAt))
            .ToListAsync(ct);
    }

    public async Task ReportAsync(CreateReportRequest request, CancellationToken ct)
    {
        var me = currentUser.RequiredId;
        var target = await FindAsync(request.UserName, ct);
        db.Reports.Add(Report.Create(me, target, request.ConversationId, request.Reason, request.Note, Now));
        await db.SaveChangesAsync(ct);
    }

    private async Task<Guid> FindAsync(string userName, CancellationToken ct) =>
        await db.Users.Where(u => u.UserName == userName).Select(u => (Guid?)u.Id).FirstOrDefaultAsync(ct)
        ?? throw new NotFoundException("İstifadəçi tapılmadı.");
}
