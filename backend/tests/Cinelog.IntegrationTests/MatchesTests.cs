using System.Net;
using System.Net.Http.Json;
using Cinelog.Application.Common;
using Cinelog.Application.Features.Matching;

namespace Cinelog.IntegrationTests;

[Collection(ApiCollection.Name)]
public sealed class MatchesTests(CinelogApiFactory api)
{
    private static async Task<List<MatchDto>> MatchesAsync(TestUser user)
    {
        var page = await user.Client.GetFromJsonAsync<PagedResult<MatchDto>>("/api/matches", CinelogApiFactory.Json);
        return page!.Items.ToList();
    }

    private static async Task RateAllAsync(TestUser user, IEnumerable<Guid> titles, decimal rating)
    {
        foreach (var t in titles) await user.RateAsync(t, rating);
    }

    [Fact]
    public async Task Identical_ratings_give_100_percent()
    {
        var (a, b) = (await api.NewUserAsync(), await api.NewUserAsync());
        var titles = await api.NewTitlesAsync(5);
        await RateAllAsync(a, titles, 4);
        await RateAllAsync(b, titles, 4);

        var match = Assert.Single(await MatchesAsync(a), m => m.User.UserName == b.UserName);

        Assert.Equal(100, match.Percent);
        Assert.Equal(5, match.SharedCount);
        Assert.Equal(3, match.Shared.Count);
    }

    [Fact]
    public async Task Opposite_ratings_give_0_percent()
    {
        var (a, b) = (await api.NewUserAsync(), await api.NewUserAsync());
        var titles = await api.NewTitlesAsync(5);
        await RateAllAsync(a, titles, 0.5m);
        await RateAllAsync(b, titles, 5);

        Assert.Equal(0, Assert.Single(await MatchesAsync(a), m => m.User.UserName == b.UserName).Percent);
    }

    [Fact]
    public async Task Fewer_than_five_shared_titles_are_not_listed()
    {
        var (a, b) = (await api.NewUserAsync(), await api.NewUserAsync());
        var titles = await api.NewTitlesAsync(4);
        await RateAllAsync(a, titles, 4);
        await RateAllAsync(b, titles, 4);

        Assert.DoesNotContain(await MatchesAsync(a), m => m.User.UserName == b.UserName);
    }

    [Fact]
    public async Task Only_the_latest_rating_counts()
    {
        var (a, b) = (await api.NewUserAsync(), await api.NewUserAsync());
        var titles = await api.NewTitlesAsync(5);
        await RateAllAsync(a, titles, 5);
        await b.RateAsync(titles[0], 1);          // köhnə qeyd
        await RateAllAsync(b, titles, 5);         // yenidən baxış: son reytinq 5

        Assert.Equal(100, Assert.Single(await MatchesAsync(a), m => m.User.UserName == b.UserName).Percent);
    }

    [Fact]
    public async Task Hidden_users_are_not_listed()
    {
        var (a, b) = (await api.NewUserAsync(), await api.NewUserAsync());
        var titles = await api.NewTitlesAsync(5);
        await RateAllAsync(a, titles, 4);
        await RateAllAsync(b, titles, 4);
        await api.HideAsync(b.UserName);

        Assert.DoesNotContain(await MatchesAsync(a), m => m.User.UserName == b.UserName);
    }

    [Fact]
    public async Task Ordered_by_percent_descending()
    {
        var (a, close, far) = (await api.NewUserAsync(), await api.NewUserAsync(), await api.NewUserAsync());
        var titles = await api.NewTitlesAsync(5);
        await RateAllAsync(a, titles, 5);
        await RateAllAsync(close, titles, 4.5m);
        await RateAllAsync(far, titles, 2);

        var names = (await MatchesAsync(a)).Select(m => m.User.UserName).Where(n => n == close.UserName || n == far.UserName);

        Assert.Equal([close.UserName, far.UserName], names);
    }

    [Fact]
    public async Task Own_new_rating_refreshes_cached_matches()
    {
        var (a, b) = (await api.NewUserAsync(), await api.NewUserAsync());
        var titles = await api.NewTitlesAsync(5);
        await RateAllAsync(b, titles, 4);
        await RateAllAsync(a, titles.Take(4), 4);
        Assert.DoesNotContain(await MatchesAsync(a), m => m.User.UserName == b.UserName);   // cache dolur

        await a.RateAsync(titles[4], 4);

        Assert.Contains(await MatchesAsync(a), m => m.User.UserName == b.UserName);
    }

    [Fact]
    public async Task Requires_login()
    {
        Assert.Equal(HttpStatusCode.Unauthorized, (await api.CreateClient().GetAsync("/api/matches")).StatusCode);
    }
}
