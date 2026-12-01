using Cinelog.Application.Abstractions;
using Cinelog.Application.Common.Exceptions;
using Cinelog.Domain.Entities;
using FluentValidation;
using Microsoft.EntityFrameworkCore;

namespace Cinelog.Application.Features.Logs;

/// <summary>
/// "İzlədim" qeydləri. Hər əməliyyat yalnız daxil olmuş istifadəçinin öz qeydləri üzərində işləyir.
/// Başqasının qeydi "tapılmadı" (404) kimi görünür — 403 qaytarsaq, qeydin mövcud olduğunu açıqlamış olardıq.
/// </summary>
public sealed class LogService(
    IAppDbContext db,
    ICurrentUser currentUser,
    TimeProvider time,
    IValidator<CreateLogRequest> createValidator,
    IValidator<UpdateLogRequest> updateValidator)
{
    private const string LogNotFound = "Qeyd tapılmadı.";

    private DateTime Now => time.GetUtcNow().UtcDateTime;

    public async Task<LogDto> CreateAsync(CreateLogRequest request, CancellationToken ct)
    {
        await createValidator.ValidateAndThrowAsync(request, ct);

        if (!await db.Titles.AnyAsync(t => t.Id == request.TitleId, ct))
            throw new NotFoundException("Başlıq tapılmadı.");

        // Reytinq/tarix səhvdirsə, LogEntry.Create DomainException atır → 400
        var entry = LogEntry.Create(
            currentUser.RequiredId, request.TitleId, request.WatchedOn, request.Rating,
            request.Review, request.ContainsSpoilers, request.IsRewatch, Now);
        db.LogEntries.Add(entry);
        await db.SaveChangesAsync(ct);

        return LogDto.From(entry);
    }

    public async Task<LogDto> UpdateAsync(Guid id, UpdateLogRequest request, CancellationToken ct)
    {
        await updateValidator.ValidateAndThrowAsync(request, ct);

        var entry = await FindOwnAsync(id, ct);
        entry.Update(request.WatchedOn, request.Rating, request.Review, request.ContainsSpoilers, request.IsRewatch, Now);
        await db.SaveChangesAsync(ct);

        return LogDto.From(entry);
    }

    public async Task DeleteAsync(Guid id, CancellationToken ct)
    {
        var entry = await FindOwnAsync(id, ct);
        db.LogEntries.Remove(entry);
        await db.SaveChangesAsync(ct);
    }

    /// <summary>Qeydi Id + sahib üzrə axtarır: başqasınınkı və mövcud olmayan eyni cavabı alır.</summary>
    private async Task<LogEntry> FindOwnAsync(Guid id, CancellationToken ct)
    {
        var userId = currentUser.RequiredId;
        return await db.LogEntries.FirstOrDefaultAsync(l => l.Id == id && l.UserId == userId, ct)
            ?? throw new NotFoundException(LogNotFound);
    }
}
