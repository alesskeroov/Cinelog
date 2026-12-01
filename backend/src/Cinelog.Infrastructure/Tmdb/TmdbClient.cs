using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using Cinelog.Application.Abstractions;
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
    private const string Language = "en-US";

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
            details.PosterPath, details.BackdropPath, details.OriginalLanguage, isAnime);
    }

    public async Task<IReadOnlyList<TmdbSearchItem>> GetPopularAsync(MediaType mediaType, CancellationToken ct)
    {
        var page = await GetAsync<ListResponse>($"{PathOf(mediaType)}/popular?language={Language}&page=1", ct);
        return (page!.Results ?? []).Select(r => ToSearchItem(r, mediaType)).ToList();   // burada media_type gəlmir
    }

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
        r.PosterPath, r.Overview);

    private static string PathOf(MediaType mediaType) => mediaType == MediaType.Movie ? "movie" : "tv";

    /// <summary>"2010-07-15" → 2010; boş və ya səhv tarix → null.</summary>
    private static int? YearOf(string? date) =>
        date is { Length: >= 4 } && int.TryParse(date.AsSpan(0, 4), out var year) ? year : null;

    // --- TMDB JSON cavablarının forması (yalnız lazım olan sahələr) ---
    // Film: title / release_date / original_title; serial: name / first_air_date / original_name.

    private sealed record ListResponse(List<ListItem>? Results);

    private sealed record ListItem(
        int Id, string? MediaType, string? Title, string? Name,
        string? ReleaseDate, string? FirstAirDate, string? PosterPath, string? Overview);

    private sealed record DetailsResponse(
        int Id, string? Title, string? Name, string? OriginalTitle, string? OriginalName, string? Overview,
        string? ReleaseDate, string? FirstAirDate, string? PosterPath, string? BackdropPath,
        string? OriginalLanguage, List<Genre>? Genres);

    private sealed record Genre(int Id, string? Name);
}
