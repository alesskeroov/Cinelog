using System.Net;
using System.Net.Http.Json;
using Cinelog.Application.Abstractions;
using Cinelog.Application.Features.Titles;
using Cinelog.Domain.Enums;

namespace Cinelog.IntegrationTests;

[Collection(ApiCollection.Name)]
public sealed class TitleDetailsTests(CinelogApiFactory api)
{
    private readonly HttpClient _client = api.CreateClient();

    private static TmdbTitleExtras Extras(string imdbId) => new(
        imdbId, 166,
        [new TmdbGenre(878, "Science Fiction"), new TmdbGenre(12, "Adventure")],
        ["US"], ["en"],
        [new TmdbCredit(1, "Denis Villeneuve", "Director", null)],
        [new TmdbCredit(2, "Timothée Chalamet", "Paul Atreides", "/t.jpg")],
        [new TmdbCredit(1, "Denis Villeneuve", "Director", null)]);

    [Fact]
    public async Task Details_combine_tmdb_extras_and_imdb_rating()
    {
        var title = await api.NewTitleAsync("Det");
        var imdbId = $"tt{Random.Shared.Next(1_000_000, 9_999_999)}";
        api.Tmdb.SetExtras(title.TmdbId!.Value, MediaType.Movie, Extras(imdbId));
        api.Imdb.Set(imdbId, 8.5m, 640_123);

        var details = await _client.GetFromJsonAsync<TitleDetailsDto>($"/api/titles/{title.Id}/details", CinelogApiFactory.Json);

        Assert.Equal(166, details!.RuntimeMinutes);
        Assert.Equal(["Science Fiction", "Adventure"], details.Genres.Select(g => g.Name));
        Assert.Equal("Denis Villeneuve", Assert.Single(details.Directors).Name);
        Assert.Equal("Paul Atreides", Assert.Single(details.Cast).Role);
        Assert.Equal(new ImdbRatingDto(8.5m, 640_123), details.Imdb);
    }

    [Fact]
    public async Task Details_are_cached()
    {
        var title = await api.NewTitleAsync("Cac");
        api.Tmdb.SetExtras(title.TmdbId!.Value, MediaType.Movie, Extras("tt0000001"));

        await _client.GetAsync($"/api/titles/{title.Id}/details");
        await _client.GetAsync($"/api/titles/{title.Id}/details");

        Assert.Equal(1, api.Tmdb.ExtrasCalls(title.TmdbId.Value, MediaType.Movie));
    }

    [Fact]
    public async Task Details_without_imdb_rating_return_null_imdb()
    {
        var title = await api.NewTitleAsync("NoI");
        api.Tmdb.SetExtras(title.TmdbId!.Value, MediaType.Movie, Extras("tt0000002"));   // reytinq verilməyib

        var details = await _client.GetFromJsonAsync<TitleDetailsDto>($"/api/titles/{title.Id}/details", CinelogApiFactory.Json);

        Assert.Null(details!.Imdb);
        Assert.Equal("tt0000002", details.ImdbId);
    }

    [Fact]
    public async Task Details_of_unknown_title_is_404()
    {
        var response = await _client.GetAsync($"/api/titles/{Guid.NewGuid()}/details");

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task Stats_count_latest_rating_per_user()
    {
        var title = await api.NewTitleAsync("Sta");
        var (a, b, c) = (await api.NewUserAsync(), await api.NewUserAsync(), await api.NewUserAsync());
        await a.RateAsync(title.Id, 2);
        await a.RateAsync(title.Id, 5);      // yenidən baxış: yalnız bu sayılır
        await b.RateAsync(title.Id, 4);
        await c.RateAsync(title.Id, null);   // qiymətsiz izləmə

        var stats = await _client.GetFromJsonAsync<TitleStatsDto>($"/api/titles/{title.Id}/stats", CinelogApiFactory.Json);

        Assert.Equal(4.5m, stats!.AverageRating);
        Assert.Equal(2, stats.RatingCount);
        Assert.Equal(3, stats.WatchedCount);
        Assert.Equal([0, 0, 0, 0, 0, 0, 0, 1, 0, 1], stats.Distribution);
    }

    [Fact]
    public async Task Stats_of_unrated_title_have_null_average()
    {
        var title = await api.NewTitleAsync("Emp");

        var stats = await _client.GetFromJsonAsync<TitleStatsDto>($"/api/titles/{title.Id}/stats", CinelogApiFactory.Json);

        Assert.Null(stats!.AverageRating);
        Assert.Equal(0, stats.WatchedCount);
    }
}
