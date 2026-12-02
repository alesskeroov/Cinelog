using System.Net;
using System.Net.Http.Json;
using Cinelog.Application.Features.Users;

namespace Cinelog.IntegrationTests;

[Collection(ApiCollection.Name)]
public sealed class UserSearchTests(CinelogApiFactory api)
{
    private static async Task<List<UserSearchResultDto>> SearchAsync(TestUser user, string q) =>
        (await user.Client.GetFromJsonAsync<List<UserSearchResultDto>>($"/api/users/search?q={Uri.EscapeDataString(q)}", CinelogApiFactory.Json))!;

    [Fact]
    public async Task Finds_by_part_of_username_case_insensitive_with_match()
    {
        var (a, b) = await api.MatchedPairAsync();
        var part = b.UserName[3..9].ToUpperInvariant();

        var result = Assert.Single(await SearchAsync(a, part), r => r.User.UserName == b.UserName);

        Assert.Equal(100, result.Percent);
        Assert.Equal(5, result.SharedCount);
    }

    [Fact]
    public async Task Excludes_self_hidden_and_blocked_users()
    {
        var a = await api.NewUserAsync();
        var (hidden, blocked) = (await api.NewUserAsync(), await api.NewUserAsync());
        await api.HideAsync(hidden.UserName);
        (await a.Client.PostAsync($"/api/users/{blocked.UserName}/block", null)).EnsureSuccessStatusCode();

        Assert.Empty(await SearchAsync(a, a.UserName));
        Assert.Empty(await SearchAsync(a, hidden.UserName));
        Assert.Empty(await SearchAsync(a, blocked.UserName));
        Assert.Empty(await SearchAsync(blocked, a.UserName));   // blok iki istiqamətdə
    }

    [Fact]
    public async Task Exact_username_comes_first()
    {
        var a = await api.NewUserAsync();
        var b = await api.NewUserAsync();

        Assert.Equal(b.UserName, (await SearchAsync(a, b.UserName))[0].User.UserName);
    }

    [Theory]
    [InlineData("a")]
    [InlineData("  ")]
    public async Task Short_query_is_rejected(string q)
    {
        var a = await api.NewUserAsync();
        Assert.Equal(HttpStatusCode.BadRequest, (await a.Client.GetAsync($"/api/users/search?q={Uri.EscapeDataString(q)}")).StatusCode);
    }

    [Fact]
    public async Task Requires_login()
    {
        Assert.Equal(HttpStatusCode.Unauthorized, (await api.CreateClient().GetAsync("/api/users/search?q=abc")).StatusCode);
    }
}
