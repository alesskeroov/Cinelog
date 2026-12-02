using Cinelog.Application.Abstractions;
using Cinelog.Domain.Entities;
using Cinelog.Domain.Enums;
using FluentValidation;
using Microsoft.EntityFrameworkCore;

namespace Cinelog.Application.Features.Tonight;

/// <summary>
/// "Bu gün nə izləyim?" çarxının namizədləri. Pillələr ardıcıl yoxlanır, filtrə uyğun ən azı
/// <see cref="TonightRules.MinItems"/> film tapan ilk pillə qaytarılır. Qalibi brauzer seçir.
/// </summary>
public sealed class TonightService(IAppDbContext db, ICurrentUser currentUser, IValidator<TonightRequest> validator)
{
    public async Task<TonightDto> GetAsync(TonightRequest request, CancellationToken ct)
    {
        await validator.ValidateAndThrowAsync(request, ct);
        var me = currentUser.RequiredId;

        var watchlist = await FromWatchlistAsync(me, request, ct);
        if (watchlist.Count >= TonightRules.MinItems) return new TonightDto(TonightSources.Watchlist, watchlist);

        return new TonightDto(TonightSources.None, []);
    }

    /// <summary>Pillə 1: öz watchlist-im, təsadüfi sıra ilə.</summary>
    private async Task<List<TonightCandidateDto>> FromWatchlistAsync(Guid me, TonightRequest request, CancellationToken ct)
    {
        var titles = db.WatchlistItems.AsNoTracking().Where(w => w.UserId == me).Select(w => w.Title);
        return await ApplyFilters(titles, request)
            .OrderBy(_ => EF.Functions.Random())
            .Take(TonightRules.MaxItems)
            .Select(t => new TonightCandidateDto(t.Id, t.TmdbId, t.MediaType, t.IsAnime, t.Name,
                t.ReleaseYear, t.PosterPath, t.GenreIds, null, null))
            .ToListAsync(ct);
    }

    /// <summary>Bazadakı başlıqlara növ/janr/onillik filtri (pillə 1 və 2 eyni qaydanı işlədir).</summary>
    private static IQueryable<Title> ApplyFilters(IQueryable<Title> query, TonightRequest r)
    {
        query = r.Type switch
        {
            TonightType.Movie => query.Where(t => t.MediaType == MediaType.Movie && !t.IsAnime),
            TonightType.Tv => query.Where(t => t.MediaType == MediaType.TvShow && !t.IsAnime),
            TonightType.Anime => query.Where(t => t.IsAnime),
            _ => query,
        };
        if (r.Genre is { } genre) query = query.Where(t => t.GenreIds.Contains(genre));
        if (r.Decade is { } decade) query = query.Where(t => t.ReleaseYear >= decade && t.ReleaseYear < decade + 10);
        return query;
    }
}
