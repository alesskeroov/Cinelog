using System.Net;
using System.Net.Http.Json;
using Cinelog.Application.Common;
using Cinelog.Application.Features.Users;

namespace Cinelog.IntegrationTests;

[Collection(ApiCollection.Name)]
public sealed class UsersTests(CinelogApiFactory api)
{
    private static async Task<ProfileDto> ProfileAsync(HttpClient client, string userName) =>
        (await client.GetFromJsonAsync<ProfileDto>($"/api/users/{userName}", CinelogApiFactory.Json))!;

    [Fact]
    public async Task Guest_sees_profile_without_match()
    {
        var a = await api.NewUserAsync();

        var profile = await ProfileAsync(api.CreateClient(), a.UserName);

        Assert.Equal(a.UserName, profile.UserName);
        Assert.False(profile.IsMe);
        Assert.Null(profile.Match);
        Assert.Null(profile.IsFollowing);
    }

    [Fact]
    public async Task Own_profile_has_settings_but_no_match()
    {
        var a = await api.NewUserAsync();

        var profile = await ProfileAsync(a.Client, a.UserName);

        Assert.True(profile.IsMe);
        Assert.Null(profile.Match);
        Assert.True(profile.IsDiscoverable);
    }

    [Fact]
    public async Task Other_profile_shows_match_and_shared_titles()
    {
        var (a, b) = (await api.NewUserAsync(), await api.NewUserAsync());
        var titles = await api.NewTitlesAsync(5);
        foreach (var t in titles) { await a.RateAsync(t, 4); await b.RateAsync(t, 4.5m); }

        var profile = await ProfileAsync(a.Client, b.UserName);

        Assert.Equal(5, profile.RatedCount);
        Assert.NotNull(profile.Match);
        Assert.Equal(89, profile.Match!.Percent);      // 1 − 0.5/4.5 = 0.888…
        Assert.Equal(5, profile.Match.SharedCount);
        var first = profile.Match.Shared[0];
        Assert.Equal((4m, 4.5m), (first.MyRating, first.TheirRating));
    }

    [Fact]
    public async Task Few_shared_titles_give_null_percent()
    {
        var (a, b) = (await api.NewUserAsync(), await api.NewUserAsync());
        foreach (var t in await api.NewTitlesAsync(2)) { await a.RateAsync(t, 4); await b.RateAsync(t, 4); }

        var match = (await ProfileAsync(a.Client, b.UserName)).Match!;

        Assert.Null(match.Percent);
        Assert.Equal(2, match.SharedCount);
    }

    [Fact]
    public async Task Follow_is_idempotent_and_updates_counts()
    {
        var (a, b) = (await api.NewUserAsync(), await api.NewUserAsync());

        Assert.Equal(HttpStatusCode.NoContent, (await a.Client.PostAsync($"/api/users/{b.UserName}/follow", null)).StatusCode);
        Assert.Equal(HttpStatusCode.NoContent, (await a.Client.PostAsync($"/api/users/{b.UserName}/follow", null)).StatusCode);
        var followed = await ProfileAsync(a.Client, b.UserName);
        Assert.Equal((1, true), (followed.Followers, followed.IsFollowing!.Value));
        Assert.Equal(1, (await ProfileAsync(a.Client, a.UserName)).Following);

        Assert.Equal(HttpStatusCode.NoContent, (await a.Client.DeleteAsync($"/api/users/{b.UserName}/follow")).StatusCode);
        Assert.Equal(HttpStatusCode.NoContent, (await a.Client.DeleteAsync($"/api/users/{b.UserName}/follow")).StatusCode);
        var unfollowed = await ProfileAsync(a.Client, b.UserName);
        Assert.Equal((0, false), (unfollowed.Followers, unfollowed.IsFollowing!.Value));
    }

    [Fact]
    public async Task Cannot_follow_self()
    {
        var a = await api.NewUserAsync();
        Assert.Equal(HttpStatusCode.BadRequest, (await a.Client.PostAsync($"/api/users/{a.UserName}/follow", null)).StatusCode);
    }

    [Fact]
    public async Task Unknown_user_returns_404()
    {
        Assert.Equal(HttpStatusCode.NotFound, (await api.CreateClient().GetAsync("/api/users/nobody_here_123")).StatusCode);
    }

    [Fact]
    public async Task Favorites_keep_order()
    {
        var a = await api.NewUserAsync();
        var titles = await api.NewTitlesAsync(2);
        foreach (var t in titles) await a.RateAsync(t, 5);

        var response = await a.Client.PutAsJsonAsync("/api/me/favorites", new { titleIds = new[] { titles[1], titles[0] } });

        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
        Assert.Equal([titles[1], titles[0]], (await ProfileAsync(a.Client, a.UserName)).Favorites.Select(f => f.Id));

        await a.Client.PutAsJsonAsync("/api/me/favorites", new { titleIds = new[] { titles[0] } });   // əvəz olunur
        Assert.Equal([titles[0]], (await ProfileAsync(a.Client, a.UserName)).Favorites.Select(f => f.Id));
    }

    [Fact]
    public async Task Favorites_reject_more_than_four_and_unrated()
    {
        var a = await api.NewUserAsync();
        var titles = await api.NewTitlesAsync(5);
        foreach (var t in titles.Take(4)) await a.RateAsync(t, 4);

        Assert.Equal(HttpStatusCode.BadRequest,
            (await a.Client.PutAsJsonAsync("/api/me/favorites", new { titleIds = titles })).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest,
            (await a.Client.PutAsJsonAsync("/api/me/favorites", new { titleIds = new[] { titles[4] } })).StatusCode);
    }

    [Fact]
    public async Task Favorites_removing_one_keeps_others_even_if_their_log_was_deleted()
    {
        var a = await api.NewUserAsync();
        var titles = await api.NewTitlesAsync(2);
        var logId = await a.RateAsync(titles[0], 5);
        await a.RateAsync(titles[1], 4);
        await a.Client.PutAsJsonAsync("/api/me/favorites", new { titleIds = titles });
        (await a.Client.DeleteAsync($"/api/logs/{logId}")).EnsureSuccessStatusCode();

        var response = await a.Client.PutAsJsonAsync("/api/me/favorites", new { titleIds = new[] { titles[0] } });   // titles[1] çıxarılır

        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
        Assert.Equal([titles[0]], (await ProfileAsync(a.Client, a.UserName)).Favorites.Select(f => f.Id));
    }

    [Fact]
    public async Task Settings_hide_from_discovery()
    {
        var a = await api.NewUserAsync();

        var response = await a.Client.PatchAsJsonAsync("/api/me/settings", new { isDiscoverable = false });

        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
        Assert.False((await ProfileAsync(a.Client, a.UserName)).IsDiscoverable);
    }

    [Fact]
    public async Task Ratings_list_latest_per_title_newest_first()
    {
        var a = await api.NewUserAsync();
        var (x, y) = (await api.NewTitleAsync(), await api.NewTitleAsync());
        await a.RateAsync(x.Id, 2);
        await a.RateAsync(y.Id, 3);
        await a.RateAsync(x.Id, 5);   // yenidən baxış

        var page = (await api.CreateClient().GetFromJsonAsync<PagedResult<RatedTitleDto>>(
            $"/api/users/{a.UserName}/ratings", CinelogApiFactory.Json))!;

        Assert.Equal([(x.Id, (decimal?)5m), (y.Id, 3m)], page.Items.Select(r => (r.Title.Id, r.Rating)));
        Assert.False(page.HasMore);
    }

    [Theory]
    [InlineData("oldest", new[] { 0, 1, 2 })]
    [InlineData("ratingHigh", new[] { 1, 0, 2 })]   // 4.5, 2, qiymətsiz (sonda)
    [InlineData("ratingLow", new[] { 0, 1, 2 })]    // 2, 4.5, qiymətsiz (sonda)
    [InlineData("recent", new[] { 2, 1, 0 })]
    [InlineData("nonsense", new[] { 2, 1, 0 })]     // tanınmayan → standart
    public async Task Ratings_can_be_sorted(string sort, int[] expectedOrder)
    {
        var a = await api.NewUserAsync();
        var titles = new[] { await api.NewTitleAsync(), await api.NewTitleAsync(), await api.NewTitleAsync() };
        await a.RateAsync(titles[0].Id, 2);
        await a.RateAsync(titles[1].Id, 4.5m);
        await a.RateAsync(titles[2].Id, null);

        var page = (await api.CreateClient().GetFromJsonAsync<PagedResult<RatedTitleDto>>(
            $"/api/users/{a.UserName}/ratings?sort={sort}", CinelogApiFactory.Json))!;

        Assert.Equal(expectedOrder.Select(i => titles[i].Id), page.Items.Select(r => r.Title.Id));
    }
}
