using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;
using Cinelog.Application.Abstractions;
using Cinelog.Application.Common;
using Cinelog.Domain.Enums;
using Microsoft.Extensions.Options;

namespace Cinelog.Infrastructure.Tmdb;

/// <summary>
/// TMDB REST API klienti (typed HttpClient). Cache burada YOXDUR — onu TitleService edir.
/// Bütün şəbəkə/server xətaları TmdbUnavailableException-a çevrilir ki, API 500 yox, 503 qaytarsın.
/// </summary>
public sealed class TmdbClient : ITmdbClient
{
    private const int AnimationGenreId = 16;
    // Hər sorğuda: sorğunun dili (ru → ru-RU, qalanı → en-US), bax ContentLanguage
    private static string Language => ContentLanguage.Tmdb;

    // TMDB JSON-u snake_case-dir: "release_date" → ReleaseDate
    private static readonly JsonSerializerOptions Json = new() { PropertyNamingPolicy = JsonNamingPolicy.SnakeCaseLower };

    private readonly HttpClient _http;

    public TmdbClient(HttpClient http, IOptions<TmdbOptions> options)
    {
        _http = http;
        _http.BaseAddress = new Uri(options.Value.BaseUrl);
        _http.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", options.Value.ApiReadToken);
    }

    public async Task<IReadOnlyList<TmdbSearchItem>> SearchAsync(string query, CancellationToken ct)
    {
        // include_adult=false: yetkin məzmun heç vaxt axtarışa düşmür
        var url = $"search/multi?query={Uri.EscapeDataString(query)}&include_adult=false&language={Language}&page=1";
        var page = await GetAsync<ListResponse>(url, ct);

        return (page!.Results ?? [])
            .Where(r => r.MediaType is "movie" or "tv")   // "person" nəticələri atılır
            .Select(r => ToSearchItem(r, r.MediaType == "movie" ? MediaType.Movie : MediaType.TvShow))
            .ToList();
    }

    public async Task<TmdbTitleDetails?> GetDetailsAsync(int tmdbId, MediaType mediaType, CancellationToken ct)
    {
        var details = await GetAsync<DetailsResponse>($"{PathOf(mediaType)}/{tmdbId}?language={Language}", ct, nullOn404: true);
        if (details is null) return null;

        var isAnime = details.OriginalLanguage == "ja" && (details.Genres?.Any(g => g.Id == AnimationGenreId) ?? false);
        return new TmdbTitleDetails(
            details.Id, mediaType,
            Name: details.Title ?? details.Name ?? string.Empty,
            OriginalName: details.OriginalTitle ?? details.OriginalName,
            details.Overview,
            ReleaseYear: YearOf(details.ReleaseDate ?? details.FirstAirDate),
            details.PosterPath, details.BackdropPath, details.OriginalLanguage, isAnime,
            GenreIds: details.Genres?.Select(g => g.Id).ToList());
    }

    public async Task<IReadOnlyList<TmdbSearchItem>> GetPopularAsync(MediaType mediaType, CancellationToken ct)
    {
        var page = await GetAsync<ListResponse>($"{PathOf(mediaType)}/popular?language={Language}&page=1", ct);
        return (page!.Results ?? []).Select(r => ToSearchItem(r, mediaType)).ToList();   // burada media_type gəlmir
    }

    public async Task<TmdbPage> DiscoverAsync(TmdbDiscoverQuery q, CancellationToken ct)
    {
        var movie = q.MediaType == MediaType.Movie;
        // Film və serialda tarix sahələrinin adı fərqlidir
        var dateField = movie ? "primary_release_date" : "first_air_date";
        var url = new System.Text.StringBuilder($"discover/{PathOf(q.MediaType)}?include_adult=false&language={Language}&page={q.Page}");

        url.Append("&sort_by=").Append(q.Sort switch
        {
            TmdbDiscoverSort.Rating => "vote_average.desc",
            TmdbDiscoverSort.Newest => $"{dateField}.desc",
            _ => "popularity.desc",
        });
        // Az səs alan filmlər reytinq sıralamasını "10/10 (1 səs)" ilə doldurur — minimum səs sayı qoyuruq
        if (q.Sort == TmdbDiscoverSort.Rating) url.Append("&vote_count.gte=300");
        if (q.Sort == TmdbDiscoverSort.Newest) url.Append("&vote_count.gte=20");

        if (q.GenreId is { } genre) url.Append("&with_genres=").Append(genre);
        if (q.MinRating is { } min)
            url.Append("&vote_average.gte=").Append(min.ToString(System.Globalization.CultureInfo.InvariantCulture))
               .Append("&vote_count.gte=50");

        // İl: həmin ilin 1 yanvar – 31 dekabr; onillik: 2010 → 2010-01-01 – 2019-12-31
        var (from, to) = q switch
        {
            { Year: { } y } => (new DateOnly(y, 1, 1), new DateOnly(y, 12, 31)),
            { Decade: { } d } => (new DateOnly(d, 1, 1), new DateOnly(d + 9, 12, 31)),
            _ => ((DateOnly?)null, (DateOnly?)null),
        };
        if (from is { } f) url.Append($"&{dateField}.gte={f:yyyy-MM-dd}");
        // Bu gündən sonra çıxacaqlar heç vaxt göstərilmir
        var until = to is { } t && t < q.ReleasedBefore ? t : q.ReleasedBefore;
        url.Append($"&{dateField}.lte={until:yyyy-MM-dd}");

        var page = await GetAsync<ListResponse>(url.ToString(), ct);
        var items = (page!.Results ?? []).Select(r => ToSearchItem(r, q.MediaType)).ToList();
        // TMDB 500-cü səhifədən o yana vermir
        return new TmdbPage(items, q.Page, Math.Min(page.TotalPages ?? 1, 500));
    }

    public async Task<IReadOnlyList<TmdbSearchItem>> GetNowPlayingAsync(CancellationToken ct)
    {
        var page = await GetAsync<ListResponse>($"movie/now_playing?language={Language}&page=1", ct);
        return (page!.Results ?? []).Select(r => ToSearchItem(r, MediaType.Movie)).ToList();
    }

    public async Task<TmdbTitleExtras?> GetExtrasAsync(int tmdbId, MediaType mediaType, CancellationToken ct)
    {
        // append_to_response: aktyorlar və xarici Id-lər eyni cavabın içində gəlir (3 sorğu yox, 1)
        var url = $"{PathOf(mediaType)}/{tmdbId}?language={Language}&append_to_response=credits,external_ids";
        var d = await GetAsync<ExtrasResponse>(url, ct, nullOn404: true);
        if (d is null) return null;

        var credits = d.Credits ?? new CreditsResponse(null, null);
        var crew = credits.Crew ?? [];

        // Film: rejissor heyətdən (job = Director); serial: yaradıcılar (created_by)
        var directors = mediaType == MediaType.Movie
            ? crew.Where(c => c.Job == "Director").Select(c => ToCredit(c, c.Job))
            : (d.CreatedBy ?? []).Select(c => new TmdbCredit(c.Id, c.Name ?? string.Empty, "Creator", c.ProfilePath));

        var cast = (credits.Cast ?? [])
            .OrderBy(c => c.Order ?? int.MaxValue)
            .Take(MaxCast)
            .Select(c => ToCredit(c, c.Character));

        // Heyətdən yalnız əsas vəzifələr, eyni adam eyni vəzifədə iki dəfə görünməsin
        var keyCrew = crew
            .Where(c => c.Job is not null && KeyCrewJobs.Contains(c.Job))
            .OrderBy(c => Array.IndexOf(KeyCrewJobs, c.Job))
            .DistinctBy(c => (c.Id, c.Job))
            .Take(MaxCrew)
            .Select(c => ToCredit(c, c.Job));

        // Film: runtime; serial: bir epizodun tipik müddəti (episode_run_time siyahısının ilki)
        int? episodeRuntime = d.EpisodeRunTime?.FirstOrDefault(m => m > 0);   // heç biri yoxdursa 0
        var runtime = d.Runtime > 0 ? d.Runtime : episodeRuntime > 0 ? episodeRuntime : null;

        // Dillər: əvvəl orijinal dil, sonra danışılan digər dillər
        var languages = new[] { d.OriginalLanguage }
            .Concat((d.SpokenLanguages ?? []).Select(l => l.Iso6391))
            .Where(code => !string.IsNullOrEmpty(code) && code != "xx")   // "xx" = dil yoxdur
            .Select(code => code!)
            .Distinct()
            .ToList();

        return new TmdbTitleExtras(
            ImdbId: NullIfEmpty(d.ImdbId) ?? NullIfEmpty(d.ExternalIds?.ImdbId),
            RuntimeMinutes: runtime,
            Genres: (d.Genres ?? []).Select(g => new TmdbGenre(g.Id, g.Name ?? string.Empty)).ToList(),
            CountryCodes: (d.ProductionCountries ?? []).Select(c => c.Iso31661).OfType<string>().Distinct().ToList(),
            LanguageCodes: languages,
            Directors: directors.ToList(),
            Cast: cast.ToList(),
            Crew: keyCrew.ToList());
    }

    private const int MaxCast = 15;
    private const int MaxCrew = 12;

    /// <summary>Göstərilən heyət vəzifələri, bu sıra ilə.</summary>
    private static readonly string[] KeyCrewJobs =
        ["Director", "Screenplay", "Writer", "Novel", "Producer", "Original Music Composer", "Director of Photography", "Editor"];

    private static TmdbCredit ToCredit(Person p, string? role) =>
        new(p.Id, p.Name ?? string.Empty, NullIfEmpty(role), p.ProfilePath);

    private static string? NullIfEmpty(string? s) => string.IsNullOrWhiteSpace(s) ? null : s;

    /// <summary>Sorğunu göndərir; xətaları vahid TmdbUnavailableException-a çevirir.</summary>
    private async Task<T?> GetAsync<T>(string url, CancellationToken ct, bool nullOn404 = false) where T : class
    {
        try
        {
            using var response = await _http.GetAsync(url, ct);
            if (nullOn404 && response.StatusCode == HttpStatusCode.NotFound) return null;
            if (!response.IsSuccessStatusCode)
                throw new TmdbUnavailableException($"TMDB {(int)response.StatusCode} qaytardı.");

            return await response.Content.ReadFromJsonAsync<T>(Json, ct)
                ?? throw new TmdbUnavailableException("TMDB boş cavab qaytardı.");
        }
        catch (HttpRequestException ex)
        {
            throw new TmdbUnavailableException("TMDB-yə qoşulmaq olmadı.", ex);
        }
        catch (TaskCanceledException ex) when (!ct.IsCancellationRequested)
        {
            // İstifadəçi sorğunu ləğv etməyibsə, bu timeout-dur
            throw new TmdbUnavailableException("TMDB vaxtında cavab vermədi.", ex);
        }
        catch (JsonException ex)
        {
            throw new TmdbUnavailableException("TMDB-nin cavabı oxunmadı.", ex);
        }
    }

    private static TmdbSearchItem ToSearchItem(ListItem r, MediaType mediaType) => new(
        r.Id, mediaType,
        Name: r.Title ?? r.Name ?? string.Empty,
        ReleaseYear: YearOf(r.ReleaseDate ?? r.FirstAirDate),
        r.PosterPath, r.Overview,
        VoteAverage: r.VoteAverage is > 0 ? Math.Round(r.VoteAverage.Value, 1) : null);   // 0 = hələ səs yoxdur

    private static string PathOf(MediaType mediaType) => mediaType == MediaType.Movie ? "movie" : "tv";

    /// <summary>"2010-07-15" → 2010; boş və ya səhv tarix → null.</summary>
    private static int? YearOf(string? date) =>
        date is { Length: >= 4 } && int.TryParse(date.AsSpan(0, 4), out var year) ? year : null;

    // --- TMDB JSON cavablarının forması (yalnız lazım olan sahələr) ---
    // Film: title / release_date / original_title; serial: name / first_air_date / original_name.

    private sealed record ListResponse(List<ListItem>? Results, int? TotalPages = null);

    private sealed record ListItem(
        int Id, string? MediaType, string? Title, string? Name,
        string? ReleaseDate, string? FirstAirDate, string? PosterPath, string? Overview, decimal? VoteAverage = null);

    private sealed record DetailsResponse(
        int Id, string? Title, string? Name, string? OriginalTitle, string? OriginalName, string? Overview,
        string? ReleaseDate, string? FirstAirDate, string? PosterPath, string? BackdropPath,
        string? OriginalLanguage, List<Genre>? Genres);

    private sealed record Genre(int Id, string? Name);

    private sealed record ExtrasResponse(
        string? ImdbId, int? Runtime, List<int>? EpisodeRunTime, string? OriginalLanguage,
        List<Genre>? Genres, List<Country>? ProductionCountries, List<SpokenLanguage>? SpokenLanguages,
        List<Person>? CreatedBy, CreditsResponse? Credits, ExternalIdsResponse? ExternalIds);

    // "iso_3166_1" snake_case qaydası ilə avtomatik uyğunlaşmır, ona görə adı açıq yazırıq
    private sealed record Country([property: JsonPropertyName("iso_3166_1")] string? Iso31661);

    private sealed record SpokenLanguage([property: JsonPropertyName("iso_639_1")] string? Iso6391);

    private sealed record CreditsResponse(List<Person>? Cast, List<Person>? Crew);

    /// <summary>Aktyor (character, order) və ya heyət üzvü (job) — eyni forma.</summary>
    private sealed record Person(int Id, string? Name, string? ProfilePath, string? Character, int? Order, string? Job);

    private sealed record ExternalIdsResponse(string? ImdbId);
}
