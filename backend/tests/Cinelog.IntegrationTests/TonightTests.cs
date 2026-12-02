using System.Net;
using System.Net.Http.Json;
using Cinelog.Application.Features.Tonight;
using Microsoft.EntityFrameworkCore;

namespace Cinelog.IntegrationTests;

[Collection(ApiCollection.Name)]
public sealed class TonightTests(CinelogApiFactory api)
{
    private static async Task<TonightDto> TonightAsync(TestUser user, string query = "")
    {
        var response = await user.Client.GetAsync($"/api/me/tonight{query}");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        return (await response.Content.ReadFromJsonAsync<TonightDto>(CinelogApiFactory.Json))!;
    }

    private static async Task AddToWatchlistAsync(TestUser user, Guid titleId) =>
        (await user.Client.PutAsync($"/api/me/watchlist/{titleId}", null)).EnsureSuccessStatusCode();

    private async Task<Guid> NewMovieAsync(params int[] genres)
    {
        var movie = api.Tmdb.AddMovie($"T{Guid.NewGuid():N}"[..16], genres: genres);
        var title = await api.CreateClient().GetFromJsonAsync<Cinelog.Application.Features.Titles.TitleDto>(
            $"/api/titles/tmdb/movie/{movie.TmdbId}", CinelogApiFactory.Json);
        return title!.Id;
    }

    [Fact]
    public async Task Watchlist_source_when_two_or_more_match()
    {
        var a = await api.NewUserAsync();
        var titles = await api.NewTitlesAsync(3);
        foreach (var t in titles) await AddToWatchlistAsync(a, t);

        var result = await TonightAsync(a);

        Assert.Equal("watchlist", result.Source);
        Assert.Equal(titles.Order(), result.Items.Select(i => i.TitleId!.Value).Order());
    }

    [Fact]
    public async Task Watchlist_caps_at_twelve()
    {
        var a = await api.NewUserAsync();
        foreach (var t in await api.NewTitlesAsync(14)) await AddToWatchlistAsync(a, t);

        var result = await TonightAsync(a);

        Assert.Equal(TonightRules.MaxItems, result.Items.Count);
        Assert.Equal(12, result.Items.Select(i => i.TitleId).Distinct().Count());
    }

    [Fact]
    public async Task Single_watchlist_match_falls_through()
    {
        var a = await api.NewUserAsync();
        var t = (await api.NewTitleAsync()).Id;
        await AddToWatchlistAsync(a, t);

        var result = await TonightAsync(a);

        Assert.NotEqual("watchlist", result.Source);
        Assert.DoesNotContain(result.Items, i => i.TitleId == t);
    }

    [Fact]
    public async Task Filters_by_genre_and_decade()
    {
        var a = await api.NewUserAsync();
        foreach (var t in new[] { await NewMovieAsync(35), await NewMovieAsync(35, 18), await NewMovieAsync(18) })
            await AddToWatchlistAsync(a, t);

        Assert.Equal(2, (await TonightAsync(a, "?genre=35")).Items.Count);
        Assert.Equal(3, (await TonightAsync(a, "?decade=2010")).Items.Count);
        Assert.NotEqual("watchlist", (await TonightAsync(a, "?decade=1990")).Source);
    }

    [Fact]
    public async Task Type_movie_excludes_anime()
    {
        var a = await api.NewUserAsync();
        var titles = await api.NewTitlesAsync(3);
        foreach (var t in titles) await AddToWatchlistAsync(a, t);
        var anime = titles[0];
        await api.WithDbAsync(db => db.Database.ExecuteSqlAsync($"update titles set is_anime = true where id = {anime}"));

        var movies = await TonightAsync(a, "?type=movie");
        Assert.Equal("watchlist", movies.Source);
        Assert.DoesNotContain(movies.Items, i => i.TitleId == anime);

        var animeOnly = await TonightAsync(a, "?type=anime");
        Assert.NotEqual("watchlist", animeOnly.Source);
    }

    [Theory]
    [InlineData("?type=cartoon")]
    [InlineData("?decade=2015")]
    [InlineData("?genre=0")]
    public async Task Bad_filters_return_400(string query)
    {
        var a = await api.NewUserAsync();
        Assert.Equal(HttpStatusCode.BadRequest, (await a.Client.GetAsync($"/api/me/tonight{query}")).StatusCode);
    }

    [Fact]
    public async Task Requires_auth() =>
        Assert.Equal(HttpStatusCode.Unauthorized, (await api.CreateClient().GetAsync("/api/me/tonight")).StatusCode);
}
