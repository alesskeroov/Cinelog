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

    /// <summary>Çarx 12-yə qədər doldurulur — testlər bir mənbənin filmlərinə baxır.</summary>
    private static List<TonightCandidateDto> From(TonightDto dto, string source) =>
        dto.Items.Where(i => i.Source == source).ToList();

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
        Assert.Equal(titles.Order(), From(result, "watchlist").Select(i => i.TitleId!.Value).Order());
    }

    [Fact]
    public async Task Short_watchlist_is_topped_up_from_fallback_tiers()
    {
        var a = await api.NewUserAsync();
        foreach (var t in await api.NewTitlesAsync(2)) await AddToWatchlistAsync(a, t);

        var result = await TonightAsync(a);

        Assert.Equal("watchlist", result.Source);
        Assert.Equal(2, From(result, "watchlist").Count);
        Assert.NotEmpty(From(result, "popular"));
        Assert.True(result.Items.Count <= TonightRules.MaxItems);
    }

    [Fact]
    public async Task Watchlist_title_loved_by_match_appears_once()
    {
        var (a, b) = await api.MatchedPairAsync();
        var (x, y, z) = ((await api.NewTitleAsync()).Id, (await api.NewTitleAsync()).Id, (await api.NewTitleAsync()).Id);
        await AddToWatchlistAsync(a, x);
        await AddToWatchlistAsync(a, y);
        await b.RateAsync(x, 5);
        await b.RateAsync(z, 5);

        var result = await TonightAsync(a);

        Assert.Single(result.Items, i => i.TitleId == x);
        Assert.Equal("watchlist", result.Items.Single(i => i.TitleId == x).Source);
        Assert.Equal("matches", result.Items.Single(i => i.TitleId == z).Source);
    }

    [Fact]
    public async Task Watchlist_caps_at_twelve()
    {
        var a = await api.NewUserAsync();
        foreach (var t in await api.NewTitlesAsync(14)) await AddToWatchlistAsync(a, t);

        var result = await TonightAsync(a);

        Assert.Equal(TonightRules.MaxItems, result.Items.Count);
        Assert.Equal(12, From(result, "watchlist").Select(i => i.TitleId).Distinct().Count());
    }

    [Fact]
    public async Task Single_watchlist_match_is_kept_but_fallback_leads()
    {
        var a = await api.NewUserAsync();
        var t = (await api.NewTitleAsync()).Id;
        await AddToWatchlistAsync(a, t);

        var result = await TonightAsync(a);

        Assert.NotEqual("watchlist", result.Source);
        Assert.Equal("watchlist", result.Items.Single(i => i.TitleId == t).Source);
    }

    [Fact]
    public async Task Filters_by_genre_and_decade()
    {
        var a = await api.NewUserAsync();
        foreach (var t in new[] { await NewMovieAsync(35), await NewMovieAsync(35, 18), await NewMovieAsync(18) })
            await AddToWatchlistAsync(a, t);

        Assert.Equal(2, From(await TonightAsync(a, "?genre=35"), "watchlist").Count);
        Assert.Equal(3, From(await TonightAsync(a, "?decade=2010"), "watchlist").Count);
        Assert.Empty(From(await TonightAsync(a, "?decade=1990"), "watchlist"));
    }

    [Fact]
    public async Task Genre_matches_equivalent_tv_and_movie_ids()
    {
        // Serialda "Döyüş və macəra" (10759), filmdə "Döyüş" (28) — "Hamısı" + Döyüş seriallari da tapmalıdır
        var a = await api.NewUserAsync();
        for (var i = 0; i < 2; i++)
        {
            var show = api.Tmdb.Add(new Cinelog.Application.Abstractions.TmdbTitleDetails(
                Cinelog.IntegrationTests.Fakes.FakeTmdbClient.NewTmdbId(), Cinelog.Domain.Enums.MediaType.TvShow,
                $"S{Guid.NewGuid():N}"[..16], null, null, 2015, null, null, "en", false, [10759]));
            var title = await api.CreateClient().GetFromJsonAsync<Cinelog.Application.Features.Titles.TitleDto>(
                $"/api/titles/tmdb/tv/{show.TmdbId}", CinelogApiFactory.Json);
            await AddToWatchlistAsync(a, title!.Id);
        }

        var result = await TonightAsync(a, "?genre=28");

        Assert.Equal("watchlist", result.Source);
        Assert.Equal(2, From(result, "watchlist").Count);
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
        Assert.Equal([anime], From(animeOnly, "watchlist").Select(i => i.TitleId!.Value));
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

    // ---- Pillə 2: uyğun insanların sevdikləri ----

    [Fact]
    public async Task Matches_source_when_watchlist_empty()
    {
        var (a, b) = await api.MatchedPairAsync();
        var (x, y) = ((await api.NewTitleAsync()).Id, (await api.NewTitleAsync()).Id);
        await b.RateAsync(x, 5);
        await b.RateAsync(y, 4.5m);

        var result = await TonightAsync(a);

        Assert.Equal("matches", result.Source);
        Assert.Equal(new[] { x, y }.Order(), From(result, "matches").Select(i => i.TitleId!.Value).Order());
        Assert.All(From(result, "matches"), i => { Assert.Equal(100, i.MatchPercent); Assert.Equal(1, i.LikedByCount); });
    }

    [Fact]
    public async Task Matches_ignore_low_ratings()
    {
        var (a, b) = await api.MatchedPairAsync();
        var liked = await api.NewTitlesAsync(2);
        foreach (var t in liked) await b.RateAsync(t, 4);
        var meh = (await api.NewTitleAsync()).Id;
        await b.RateAsync(meh, 3.5m);

        var result = await TonightAsync(a);

        Assert.Equal("matches", result.Source);
        Assert.DoesNotContain(result.Items, i => i.TitleId == meh);
    }

    [Fact]
    public async Task Matches_exclude_titles_i_logged()
    {
        var (a, b) = await api.MatchedPairAsync();
        var titles = await api.NewTitlesAsync(3);
        foreach (var t in titles) await b.RateAsync(t, 5);
        await a.RateAsync(titles[0], 2);

        var result = await TonightAsync(a);

        Assert.Equal("matches", result.Source);
        Assert.Equal(titles.Skip(1).Order(), From(result, "matches").Select(i => i.TitleId!.Value).Order());
    }

    [Fact]
    public async Task Matches_ignore_blocked_users()
    {
        var (a, b) = await api.MatchedPairAsync();
        foreach (var t in await api.NewTitlesAsync(2)) await b.RateAsync(t, 5);
        Assert.Equal("matches", (await TonightAsync(a)).Source);   // uyğunluq keşi B ilə doldu
        // Blok keşi silmir — köhnə keşdə B olsa da, onun filmləri çıxmamalıdır
        (await a.Client.PostAsync($"/api/users/{b.UserName}/block", null)).EnsureSuccessStatusCode();

        var after = await TonightAsync(a);
        Assert.NotEqual("matches", after.Source);
        Assert.Empty(From(after, "matches"));
    }

    [Fact]
    public async Task Matches_count_how_many_matches_liked_it()
    {
        var (a, b, c) = (await api.NewUserAsync(), await api.NewUserAsync(), await api.NewUserAsync());
        foreach (var t in await api.NewTitlesAsync(5)) { await a.RateAsync(t, 4); await b.RateAsync(t, 4); await c.RateAsync(t, 4); }
        var (x, y) = ((await api.NewTitleAsync()).Id, (await api.NewTitleAsync()).Id);
        await b.RateAsync(x, 5);
        await c.RateAsync(x, 5);
        await b.RateAsync(y, 5);

        var result = await TonightAsync(a);

        Assert.Equal("matches", result.Source);
        Assert.Equal(2, result.Items.Single(i => i.TitleId == x).LikedByCount);
        Assert.Equal(1, result.Items.Single(i => i.TitleId == y).LikedByCount);
    }

    // ---- Pillə 3: populyar (FakeTmdbClient.DiscoverAsync TmdbId > 900_000 olanların ilk 3-nü qaytarır) ----

    private async Task LogPopularMovieAsync(TestUser user, int tmdbId)
    {
        var title = await api.CreateClient().GetFromJsonAsync<Cinelog.Application.Features.Titles.TitleDto>(
            $"/api/titles/tmdb/movie/{tmdbId}", CinelogApiFactory.Json);
        await user.RateAsync(title!.Id, 3);
    }

    [Fact]
    public async Task Popular_source_for_brand_new_user()
    {
        var a = await api.NewUserAsync();

        var result = await TonightAsync(a);

        Assert.Equal("popular", result.Source);
        Assert.True(result.Items.Count >= 2);
        Assert.All(result.Items, i => { Assert.Equal("popular", i.Source); Assert.Null(i.TitleId); Assert.True(i.TmdbId > 900_000); });
    }

    [Fact]
    public async Task Popular_passes_filters_to_tmdb()
    {
        var a = await api.NewUserAsync();

        await TonightAsync(a, "?type=anime&decade=2000");

        Assert.Contains(api.Tmdb.DiscoverQueries,
            q => q.MediaType == Cinelog.Domain.Enums.MediaType.TvShow && q.GenreId == 16 && q.Decade == 2000);
    }

    [Fact]
    public async Task Popular_excludes_titles_i_logged()
    {
        var a = await api.NewUserAsync();
        var before = await TonightAsync(a);
        var logged = before.Items[0].TmdbId!.Value;
        await LogPopularMovieAsync(a, logged);

        var after = await TonightAsync(a);

        Assert.Equal("popular", after.Source);
        Assert.DoesNotContain(after.Items, i => i.TmdbId == logged);
    }

    [Fact]
    public async Task None_when_nothing_matches()
    {
        var a = await api.NewUserAsync();
        var popular = (await TonightAsync(a)).Items.Select(i => i.TmdbId!.Value).ToList();
        foreach (var id in popular.Skip(1)) await LogPopularMovieAsync(a, id);

        var result = await TonightAsync(a);

        Assert.Equal("none", result.Source);
    }

    [Fact]
    public async Task Tmdb_down_returns_none_not_500()
    {
        var a = await api.NewUserAsync();
        api.Tmdb.ThrowUnavailable = true;
        try
        {
            // Discover keşinə düşməmiş unikal filtr — TMDB həqiqətən çağırılsın
            Assert.Equal("none", (await TonightAsync(a, "?type=tv&decade=1880")).Source);
        }
        finally { api.Tmdb.ThrowUnavailable = false; }
    }

    [Fact]
    public async Task Requires_auth() =>
        Assert.Equal(HttpStatusCode.Unauthorized, (await api.CreateClient().GetAsync("/api/me/tonight")).StatusCode);
}
