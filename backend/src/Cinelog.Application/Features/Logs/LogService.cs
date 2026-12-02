using Cinelog.Application.Abstractions;
using Cinelog.Application.Common.Exceptions;
using Cinelog.Application.Features.Matching;
using Cinelog.Domain.Entities;
using FluentValidation;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;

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
    IValidator<UpdateLogRequest> updateValidator,
    IMemoryCache cache)
{
    private const string LogNotFound = "Qeyd tapılmadı.";
    private const int MyLogsLimit = 100;

    private DateTime Now => time.GetUtcNow().UtcDateTime;

    /// <summary>Öz qeydlərin, yenidən köhnəyə doğru (ən çox 100). titleId verilibsə, yalnız o başlıq üzrə.</summary>
    public async Task<IReadOnlyList<MyLogDto>> GetMineAsync(Guid? titleId, CancellationToken ct)
    {
        var userId = currentUser.RequiredId;
        var query = db.LogEntries.AsNoTracking().Where(l => l.UserId == userId);
        if (titleId is { } id)
            query = query.Where(l => l.TitleId == id);

        // Select ilə yalnız lazım olan sütunlar oxunur (bütün Title obyekti yüklənmir).
        // Id UUID v7-dir (vaxta görə artır) — eyni CreatedAt olanda sıranı sabit saxlayır.
        return await query
            .OrderByDescending(l => l.CreatedAt).ThenByDescending(l => l.Id)
            .Take(MyLogsLimit)
            .Select(l => new MyLogDto(
                l.Id, l.TitleId, l.Title.TmdbId, l.Title.MediaType, l.WatchedOn, l.Rating, l.Review,
                l.ContainsSpoilers, l.IsRewatch, l.CreatedAt, l.UpdatedAt))
            .ToListAsync(ct);
    }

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
        // İzlədisə, "İzləyəcəyəm"də qalmasına ehtiyac yoxdur (Letterboxd kimi) — eyni SaveChanges-də
        var watchlisted = await db.WatchlistItems
            .FirstOrDefaultAsync(w => w.UserId == entry.UserId && w.TitleId == entry.TitleId, ct);
        if (watchlisted is not null) db.WatchlistItems.Remove(watchlisted);
        await db.SaveChangesAsync(ct);
        InvalidateMatches();

        return LogDto.From(entry);
    }

    public async Task<LogDto> UpdateAsync(Guid id, UpdateLogRequest request, CancellationToken ct)
    {
        await updateValidator.ValidateAndThrowAsync(request, ct);

        var entry = await FindOwnAsync(id, ct);
        entry.Update(request.WatchedOn, request.Rating, request.Review, request.ContainsSpoilers, request.IsRewatch, Now);
        await db.SaveChangesAsync(ct);
        InvalidateMatches();

        return LogDto.From(entry);
    }

    public async Task DeleteAsync(Guid id, CancellationToken ct)
    {
        var entry = await FindOwnAsync(id, ct);
        db.LogEntries.Remove(entry);
        await db.SaveChangesAsync(ct);
        InvalidateMatches();
    }

    /// <summary>Reytinqlər dəyişdi: öz uyğunluq siyahın yenidən hesablansın (başqalarınınkı ən gec 5 dəqiqəyə).</summary>
    private void InvalidateMatches() => cache.Remove(MatchCacheKeys.For(currentUser.RequiredId));

    /// <summary>Qeydi Id + sahib üzrə axtarır: başqasınınkı və mövcud olmayan eyni cavabı alır.</summary>
    private async Task<LogEntry> FindOwnAsync(Guid id, CancellationToken ct)
    {
        var userId = currentUser.RequiredId;
        return await db.LogEntries.FirstOrDefaultAsync(l => l.Id == id && l.UserId == userId, ct)
            ?? throw new NotFoundException(LogNotFound);
    }
}
