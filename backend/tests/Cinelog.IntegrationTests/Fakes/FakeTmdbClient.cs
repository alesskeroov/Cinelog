using System.Collections.Concurrent;
using Cinelog.Application.Abstractions;
using Cinelog.Domain.Enums;

namespace Cinelog.IntegrationTests.Fakes;

/// <summary>
/// İnteqrasiya testlərində real TMDB-nin yerinə. Yaddaşdakı məlumatı qaytarır,
/// çağırışları sayır və lazım olanda "TMDB çökdü" vəziyyətini təqlid edir.
/// Bütün testlər bir nüsxəni paylaşır, ona görə hər test unikal ad və Id istifadə edir.
/// </summary>
public sealed class FakeTmdbClient : ITmdbClient
{
    private readonly ConcurrentDictionary<(int, MediaType), TmdbTitleDetails> _titles = new();
    private readonly ConcurrentDictionary<(int, MediaType), int> _detailsCalls = new();
    private readonly ConcurrentDictionary<(int, MediaType), TmdbTitleExtras> _extras = new();
    private readonly ConcurrentDictionary<(int, MediaType), int> _extrasCalls = new();

    public FakeTmdbClient()
    {
        // Populyar siyahı üçün 20 film + 20 serial
        for (var i = 1; i <= 20; i++)
        {
            Add(new TmdbTitleDetails(900_000 + i, MediaType.Movie, $"Popular Movie {i}", null, null, 2020, null, null, "en", false));
            Add(new TmdbTitleDetails(900_000 + i, MediaType.TvShow, $"Popular Show {i}", null, null, 2021, null, null, "en", false));
        }
    }

    public ConcurrentQueue<string> SearchQueries { get; } = new();

    /// <summary>true olanda hər çağırış TmdbUnavailableException atır.</summary>
    public bool ThrowUnavailable { get; set; }

    public static int NewTmdbId() => Random.Shared.Next(1, 800_000);

    public TmdbTitleDetails Add(TmdbTitleDetails details)
    {
        _titles[(details.TmdbId, details.MediaType)] = details;
        return details;
    }

    public TmdbTitleDetails AddMovie(string name, int? tmdbId = null, int[]? genres = null) =>
        Add(new TmdbTitleDetails(tmdbId ?? NewTmdbId(), MediaType.Movie, name, name, "Overview", 2010, "/p.jpg", "/b.jpg", "en", false, genres));

    public int DetailsCalls(int tmdbId, MediaType mediaType) => _detailsCalls.GetValueOrDefault((tmdbId, mediaType));

    public Task<IReadOnlyList<TmdbSearchItem>> SearchAsync(string query, CancellationToken ct)
    {
        ThrowIfDown();
        SearchQueries.Enqueue(query);
        IReadOnlyList<TmdbSearchItem> results = _titles.Values
            .Where(t => t.Name.Contains(query, StringComparison.OrdinalIgnoreCase))
            .Select(ToItem)
            .ToList();
        return Task.FromResult(results);
    }

    public async Task<TmdbTitleDetails?> GetDetailsAsync(int tmdbId, MediaType mediaType, CancellationToken ct)
    {
        ThrowIfDown();
        _detailsCalls.AddOrUpdate((tmdbId, mediaType), 1, (_, n) => n + 1);
        await Task.Delay(50, ct);   // eyni anda gələn sorğuların "yarışma" ehtimalını artırır
        return _titles.GetValueOrDefault((tmdbId, mediaType));
    }

    public Task<IReadOnlyList<TmdbSearchItem>> GetPopularAsync(MediaType mediaType, CancellationToken ct)
    {
        ThrowIfDown();
        IReadOnlyList<TmdbSearchItem> results = _titles.Values
            .Where(t => t.MediaType == mediaType && t.TmdbId > 900_000)
            .OrderBy(t => t.TmdbId)
            .Select(ToItem)
            .ToList();
        return Task.FromResult(results);
    }

    /// <summary>Son DiscoverAsync sorğuları (testlər süzgəcin düzgün ötürüldüyünü yoxlayır).</summary>
    public ConcurrentQueue<TmdbDiscoverQuery> DiscoverQueries { get; } = new();

    /// <summary>Discover nəticəsi: populyar filmlərin ilk 3-ü, cəmi 2 səhifə.</summary>
    public Task<TmdbPage> DiscoverAsync(TmdbDiscoverQuery query, CancellationToken ct)
    {
        ThrowIfDown();
        DiscoverQueries.Enqueue(query);
        IReadOnlyList<TmdbSearchItem> items = _titles.Values
            .Where(t => t.MediaType == query.MediaType && t.TmdbId > 900_000)
            .OrderBy(t => t.TmdbId).Take(3)
            .Select(t => ToItem(t) with { VoteAverage = 7.5m })
            .ToList();
        return Task.FromResult(new TmdbPage(items, query.Page, TotalPages: 2));
    }

    public Task<IReadOnlyList<TmdbSearchItem>> GetNowPlayingAsync(CancellationToken ct)
    {
        ThrowIfDown();
        IReadOnlyList<TmdbSearchItem> items = _titles.Values
            .Where(t => t.MediaType == MediaType.Movie && t.TmdbId > 900_000)
            .OrderByDescending(t => t.TmdbId).Take(5).Select(ToItem).ToList();
        return Task.FromResult(items);
    }

    /// <summary>Başlığa janr/aktyor və s. verir. Verilməyibsə GetExtrasAsync null qaytarır (TMDB 404).</summary>
    public void SetExtras(int tmdbId, MediaType mediaType, TmdbTitleExtras extras) => _extras[(tmdbId, mediaType)] = extras;

    public int ExtrasCalls(int tmdbId, MediaType mediaType) => _extrasCalls.GetValueOrDefault((tmdbId, mediaType));

    public Task<TmdbTitleExtras?> GetExtrasAsync(int tmdbId, MediaType mediaType, CancellationToken ct)
    {
        ThrowIfDown();
        _extrasCalls.AddOrUpdate((tmdbId, mediaType), 1, (_, n) => n + 1);
        return Task.FromResult(_extras.GetValueOrDefault((tmdbId, mediaType)));
    }

    private void ThrowIfDown()
    {
        if (ThrowUnavailable) throw new TmdbUnavailableException("Fake TMDB is down.");
    }

    private static TmdbSearchItem ToItem(TmdbTitleDetails t) =>
        new(t.TmdbId, t.MediaType, t.Name, t.ReleaseYear, t.PosterPath, t.Overview);
}
