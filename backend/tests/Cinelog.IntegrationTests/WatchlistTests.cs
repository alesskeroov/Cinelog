using System.Net;
using System.Net.Http.Json;
using Cinelog.Application.Common;
using Cinelog.Application.Features.Watchlist;

namespace Cinelog.IntegrationTests;

[Collection(ApiCollection.Name)]
public sealed class WatchlistTests(CinelogApiFactory api)
{
    private static async Task<bool> StatusAsync(TestUser user, Guid titleId) =>
        (await user.Client.GetFromJsonAsync<WatchlistStatusDto>($"/api/me/watchlist/{titleId}", CinelogApiFactory.Json))!.InWatchlist;

    private static async Task AddAsync(TestUser user, Guid titleId) =>
        Assert.Equal(HttpStatusCode.NoContent, (await user.Client.PutAsync($"/api/me/watchlist/{titleId}", null)).StatusCode);

    private static async Task<PagedResult<WatchlistEntryDto>> ListAsync(HttpClient client, string userName) =>
        (await client.GetFromJsonAsync<PagedResult<WatchlistEntryDto>>($"/api/users/{userName}/watchlist", CinelogApiFactory.Json))!;

    [Fact]
    public async Task Watchlist_add_and_remove_are_idempotent()
    {
        var a = await api.NewUserAsync();
        var t = await api.NewTitleAsync();

        await AddAsync(a, t.Id);
        await AddAsync(a, t.Id);
        Assert.Single((await ListAsync(a.Client, a.UserName)).Items);

        for (var i = 0; i < 2; i++)
            Assert.Equal(HttpStatusCode.NoContent, (await a.Client.DeleteAsync($"/api/me/watchlist/{t.Id}")).StatusCode);
        Assert.Empty((await ListAsync(a.Client, a.UserName)).Items);
    }

    [Fact]
    public async Task Watchlist_is_newest_first_and_public()
    {
        var a = await api.NewUserAsync();
        var t = await api.NewTitlesAsync(2);
        await AddAsync(a, t[0]);
        await AddAsync(a, t[1]);

        var page = await ListAsync(api.CreateClient(), a.UserName);

        Assert.Equal([t[1], t[0]], page.Items.Select(i => i.Title.Id));
    }

    [Fact]
    public async Task Watchlist_hidden_between_blocked_users()
    {
        var (a, b) = (await api.NewUserAsync(), await api.NewUserAsync());
        (await a.Client.PostAsync($"/api/users/{b.UserName}/block", null)).EnsureSuccessStatusCode();

        Assert.Equal(HttpStatusCode.NotFound, (await b.Client.GetAsync($"/api/users/{a.UserName}/watchlist")).StatusCode);
    }

    [Fact]
    public async Task Status_reflects_membership()
    {
        var a = await api.NewUserAsync();
        var t = await api.NewTitleAsync();

        Assert.False(await StatusAsync(a, t.Id));
        await AddAsync(a, t.Id);
        Assert.True(await StatusAsync(a, t.Id));
    }

    [Fact]
    public async Task Logging_a_title_removes_it_from_watchlist()
    {
        var a = await api.NewUserAsync();
        var t = await api.NewTitleAsync();
        await AddAsync(a, t.Id);

        await a.RateAsync(t.Id, null);

        Assert.False(await StatusAsync(a, t.Id));
    }

    [Fact]
    public async Task Add_unknown_title_returns_404()
    {
        var a = await api.NewUserAsync();

        Assert.Equal(HttpStatusCode.NotFound, (await a.Client.PutAsync($"/api/me/watchlist/{Guid.NewGuid()}", null)).StatusCode);
    }
}
