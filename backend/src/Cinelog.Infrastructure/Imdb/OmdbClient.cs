using System.Globalization;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;
using Cinelog.Application.Abstractions;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace Cinelog.Infrastructure.Imdb;

/// <summary>
/// OMDb API vasitəsilə IMDb reytinqi. Cache burada YOXDUR — onu TitleService edir.
/// TmdbClient-dən fərqi: xəta olanda istisna atmır, null qaytarır (reytinq olmasa da səhifə açılmalıdır).
/// </summary>
public sealed class OmdbClient(HttpClient http, IOptions<OmdbOptions> options, ILogger<OmdbClient> logger) : IImdbRatingClient
{
    public async Task<ImdbRating?> GetRatingAsync(string imdbId, CancellationToken ct)
    {
        var key = options.Value.ApiKey;
        if (string.IsNullOrWhiteSpace(key)) return null;   // açar qurulmayıb

        var url = $"{options.Value.BaseUrl}?i={Uri.EscapeDataString(imdbId)}&apikey={Uri.EscapeDataString(key)}";
        try
        {
            var response = await http.GetFromJsonAsync<OmdbResponse>(url, ct);
            return Parse(response);
        }
        catch (Exception ex) when (ex is HttpRequestException or JsonException
                                   || (ex is TaskCanceledException && !ct.IsCancellationRequested))
        {
            // Açarı log-a yazmırıq, yalnız Id-ni
            logger.LogWarning(ex, "OMDb reytinqi alınmadı: {ImdbId}", imdbId);
            return null;
        }
    }

    /// <summary>OMDb rəqəmləri mətn kimi qaytarır: "8.5", "640,123"; olmayanda "N/A".</summary>
    private static ImdbRating? Parse(OmdbResponse? r)
    {
        if (r is not { Response: "True" }) return null;
        if (!decimal.TryParse(r.ImdbRating, NumberStyles.AllowDecimalPoint, CultureInfo.InvariantCulture, out var rating))
            return null;
        _ = int.TryParse(r.ImdbVotes, NumberStyles.AllowThousands, CultureInfo.InvariantCulture, out var votes);
        return new ImdbRating(rating, votes);
    }

    // OMDb JSON-u PascalCase-dir, "imdbRating" isə kiçik hərflə başlayır — adları açıq yazırıq
    private sealed record OmdbResponse(
        [property: JsonPropertyName("Response")] string? Response,
        [property: JsonPropertyName("imdbRating")] string? ImdbRating,
        [property: JsonPropertyName("imdbVotes")] string? ImdbVotes);
}
