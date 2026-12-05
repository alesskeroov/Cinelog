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
                    i.Note, i.Title.GenreIds,
                    me != null && db.LogEntries.Any(e => e.UserId == me && e.TitleId == i.TitleId))).ToList(),
                l.CreatedAt, l.UpdatedAt,
                db.ListLikes.Count(x => x.ListId == l.Id),
                me != null && db.ListLikes.Any(x => x.ListId == l.Id && x.UserId == me)))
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

    /// <summary>
    /// Ümumi səhifə: bütün açıq siyahılar. popular = ən çox bəyənilən yuxarıda (bərabərdə yenisi), əks halda yenilər yuxarıda.
    /// "Kəşfdə göstər" ayarı burada rol oynamır.
    /// </summary>
    public async Task<PagedResult<ListSummaryDto>> BrowseAsync(int page, bool popular, CancellationToken ct)
    {
        page = Math.Max(1, page);
        var query = db.UserLists.AsNoTracking().Where(l => l.IsPublic);
        if (currentUser.Id is { } me)
            query = query.Where(l => !db.Blocks.Any(b =>
                (b.BlockerId == me && b.BlockedId == l.OwnerId) || (b.BlockerId == l.OwnerId && b.BlockedId == me)));

        var ordered = popular
            ? query.OrderByDescending(l => db.ListLikes.Count(x => x.ListId == l.Id)).ThenByDescending(l => l.CreatedAt).ThenByDescending(l => l.Id)
            : query.OrderByDescending(l => l.CreatedAt).ThenByDescending(l => l.Id);
        return await PageAsync(ordered, page, ct);
    }

    /// <summary>Profil tabı: sahibi hamısını, başqası yalnız açıqları görür. Blok → 404.</summary>
    public async Task<PagedResult<ListSummaryDto>> GetUserListsAsync(string userName, int page, CancellationToken ct)
    {
        page = Math.Max(1, page);
        var ownerId = await db.Users.Where(u => u.UserName == userName).Select(u => (Guid?)u.Id).FirstOrDefaultAsync(ct)
            ?? throw new NotFoundException(UserNotFound);
        var me = currentUser.Id;
        if (me is { } m && m != ownerId && await db.IsBlockedAsync(m, ownerId, ct))
            throw new NotFoundException(UserNotFound);

        var query = db.UserLists.AsNoTracking().Where(l => l.OwnerId == ownerId);
        if (me != ownerId) query = query.Where(l => l.IsPublic);

        return await PageAsync(query.OrderByDescending(l => l.UpdatedAt).ThenByDescending(l => l.Id), page, ct);
    }

    /// <summary>Öz siyahılarım (hamısı). titleId verilibsə, hər birində o filmin olub-olmadığı.</summary>
    public async Task<IReadOnlyList<MyListOptionDto>> GetMineAsync(Guid? titleId, CancellationToken ct)
    {
        var me = currentUser.RequiredId;
        return await db.UserLists.AsNoTracking()
            .Where(l => l.OwnerId == me)
            .OrderByDescending(l => l.UpdatedAt).ThenByDescending(l => l.Id)
            .Select(l => new MyListOptionDto(l.Id, l.Name, l.IsPublic, l.Items.Count,
                titleId != null && l.Items.Any(i => i.TitleId == titleId)))
            .ToListAsync(ct);
    }

    /// <summary>Filmi sona əlavə et (film səhifəsindən). Artıq varsa heç nə dəyişmir.</summary>
    public async Task AddItemAsync(Guid id, Guid titleId, CancellationToken ct)
    {
        var list = await FindOwnAsync(id, ct);
        await EnsureTitlesExistAsync([new ListItemInput(titleId, null)], ct);
        if (list.AddItem(titleId, Now)) await SaveAsync(ct);
    }

    /// <summary>Filmi çıxar. Yoxdursa heç nə dəyişmir.</summary>
    public async Task RemoveItemAsync(Guid id, Guid titleId, CancellationToken ct)
    {
        var list = await FindOwnAsync(id, ct);
        if (list.RemoveItem(titleId, Now)) await SaveAsync(ct);
    }

    private const string UserNotFound = "İstifadəçi tapılmadı.";
    private const int PageSize = 30;
    private const int DescriptionPreviewLength = 200;
    private const int PreviewPosterCount = 4;

    private async Task<PagedResult<ListSummaryDto>> PageAsync(IQueryable<UserList> ordered, int page, CancellationToken ct)
    {
        // Bir əlavə sətir oxuyuruq: varsa, "daha çox" var (ayrıca COUNT sorğusu lazım olmur)
        var rows = await ordered
            .Skip((page - 1) * PageSize).Take(PageSize + 1)
            .Select(l => new ListSummaryDto(
                l.Id, l.Name,
                l.Description == null || l.Description.Length <= DescriptionPreviewLength
                    ? l.Description : l.Description.Substring(0, DescriptionPreviewLength) + "…",
                l.IsPublic,
                new UserSummaryDto(l.Owner.UserName, l.Owner.DisplayName, l.Owner.AvatarUrl),
                l.Items.Count,
                l.Items.OrderBy(i => i.Position).Where(i => i.Title.PosterPath != null)
                    .Take(PreviewPosterCount).Select(i => i.Title.PosterPath!).ToList(),
                l.UpdatedAt,
                db.ListLikes.Count(x => x.ListId == l.Id)))
            .ToListAsync(ct);
        return new PagedResult<ListSummaryDto>(rows.Take(PageSize).ToList(), page, rows.Count > PageSize);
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
