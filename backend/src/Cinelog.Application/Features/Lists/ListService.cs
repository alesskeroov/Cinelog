using Cinelog.Application.Abstractions;
using Cinelog.Application.Common;
using Cinelog.Application.Common.Exceptions;
using Cinelog.Application.Features.Moderation;
using Cinelog.Domain.Entities;
using FluentValidation;
using Microsoft.EntityFrameworkCore;

namespace Cinelog.Application.Features.Lists;

/// <summary>
/// İstifadəçi siyahıları. Gizli siyahı, başqasının siyahısını dəyişmək və bloklanmış tərəf — hamısı 404:
/// 403 qaytarsaq, siyahının mövcud olduğunu açıqlamış olardıq.
/// </summary>
public sealed class ListService(
    IAppDbContext db,
    ICurrentUser currentUser,
    TimeProvider time,
    IValidator<CreateListRequest> createValidator,
    IValidator<UpdateListRequest> updateValidator)
{
    private const string ListNotFound = "Siyahı tapılmadı.";

    private DateTime Now => time.GetUtcNow().UtcDateTime;

    public async Task<ListDetailsDto> GetAsync(Guid id, CancellationToken ct)
    {
        var me = currentUser.Id;
        var list = await db.UserLists.AsNoTracking()
            .Where(l => l.Id == id)
            .Select(l => new ListDetailsDto(
                l.Id, l.Name, l.Description, l.IsPublic,
                new UserSummaryDto(l.Owner.UserName, l.Owner.DisplayName, l.Owner.AvatarUrl),
                l.OwnerId == me, l.Version,
                l.Items.OrderBy(i => i.Position).Select(i => new ListItemDto(i.Position,
                    new TitleRefDto(i.Title.Id, i.Title.TmdbId, i.Title.MediaType, i.Title.Name, i.Title.PosterPath, i.Title.ReleaseYear),
                    i.Note)).ToList(),
                l.CreatedAt, l.UpdatedAt))
            .FirstOrDefaultAsync(ct) ?? throw new NotFoundException(ListNotFound);

        if (!list.IsMine)
        {
            if (!list.IsPublic) throw new NotFoundException(ListNotFound);
            if (me is { } m && await IsBlockedWithOwnerAsync(m, id, ct)) throw new NotFoundException(ListNotFound);
        }
        return list;
    }

    public async Task<ListDetailsDto> CreateAsync(CreateListRequest request, CancellationToken ct)
    {
        await createValidator.ValidateAndThrowAsync(request, ct);
        var items = request.Items ?? [];
        await EnsureTitlesExistAsync(items, ct);

        // Adın/filmlərin səhvi UserList-də DomainException → 400
        var list = UserList.Create(currentUser.RequiredId, request.Name, request.Description, request.IsPublic, Now, ToDomain(items));
        db.UserLists.Add(list);
        await db.SaveChangesAsync(ct);
        return await GetAsync(list.Id, ct);
    }

    public async Task<ListDetailsDto> UpdateAsync(Guid id, UpdateListRequest request, CancellationToken ct)
    {
        await updateValidator.ValidateAndThrowAsync(request, ct);
        var list = await FindOwnAsync(id, ct);
        if (list.Version != request.Version)
            throw new ConflictException("Siyahı başqa yerdə dəyişib. Yenidən yüklə.");
        await EnsureTitlesExistAsync(request.Items, ct);

        list.Update(request.Name, request.Description, request.IsPublic, Now);
        list.ReplaceItems(ToDomain(request.Items), Now);
        await SaveAsync(ct);
        return await GetAsync(id, ct);
    }

    public async Task DeleteAsync(Guid id, CancellationToken ct)
    {
        var list = await FindOwnAsync(id, ct);
        db.UserLists.Remove(list);   // elementlər cascade ilə silinir
        await db.SaveChangesAsync(ct);
    }

    /// <summary>Daxil olmuş istifadəçinin öz siyahısı (elementləri ilə, izlənən). Başqasınınkı → 404.</summary>
    private async Task<UserList> FindOwnAsync(Guid id, CancellationToken ct)
    {
        var me = currentUser.RequiredId;
        return await db.UserLists.Include(l => l.Items)
            .FirstOrDefaultAsync(l => l.Id == id && l.OwnerId == me, ct)
            ?? throw new NotFoundException(ListNotFound);
    }

    /// <summary>Arada başqa sorğu siyahını dəyişibsə (Version concurrency token), EF istisnası 409-a çevrilir.</summary>
    private async Task SaveAsync(CancellationToken ct)
    {
        try { await db.SaveChangesAsync(ct); }
        catch (DbUpdateConcurrencyException) { throw new ConflictException("Siyahı başqa yerdə dəyişib. Yenidən yüklə."); }
    }

    private async Task EnsureTitlesExistAsync(IReadOnlyList<ListItemInput> items, CancellationToken ct)
    {
        var ids = items.Select(i => i.TitleId).Distinct().ToList();
        if (ids.Count == 0) return;
        var found = await db.Titles.CountAsync(t => ids.Contains(t.Id), ct);
        if (found != ids.Count) throw new NotFoundException("Başlıq tapılmadı.");
    }

    private async Task<bool> IsBlockedWithOwnerAsync(Guid me, Guid listId, CancellationToken ct)
    {
        var ownerId = await db.UserLists.Where(l => l.Id == listId).Select(l => l.OwnerId).FirstAsync(ct);
        return await db.IsBlockedAsync(me, ownerId, ct);
    }

    private static List<(Guid TitleId, string? Note)> ToDomain(IReadOnlyList<ListItemInput> items) =>
        items.Select(i => (i.TitleId, i.Note)).ToList();
}
