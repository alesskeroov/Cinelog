using System.Net;
using System.Net.Http.Json;
using Cinelog.Application.Common;
using Cinelog.Application.Features.Matching;
using Cinelog.Application.Features.Users;

namespace Cinelog.IntegrationTests;

[Collection(ApiCollection.Name)]
public sealed class ProfileEditTests(CinelogApiFactory api)
{
    private static async Task<ProfileDto> ProfileAsync(HttpClient client, string userName) =>
        (await client.GetFromJsonAsync<ProfileDto>($"/api/users/{userName}", CinelogApiFactory.Json))!;

    private static async Task<PagedResult<FollowUserDto>> ListAsync(HttpClient client, string userName, string kind) =>
        (await client.GetFromJsonAsync<PagedResult<FollowUserDto>>($"/api/users/{userName}/{kind}", CinelogApiFactory.Json))!;

    [Fact]
    public async Task Edits_profile()
    {
        var a = await api.NewUserAsync();

        var response = await a.Client.PutAsJsonAsync("/api/me/profile",
            new { userName = a.UserName, bio = "Sci-fi və anime", link = "instagram.com/aysel" });

        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
        var profile = await ProfileAsync(api.CreateClient(), a.UserName);
        Assert.Equal((a.UserName, "Sci-fi və anime", "https://instagram.com/aysel"), (profile.DisplayName, profile.Bio, profile.Link));
    }

    [Fact]
    public async Task Gender_and_email_are_visible_only_to_owner()
    {
        var (a, b) = (await api.NewUserAsync(), await api.NewUserAsync());

        var response = await a.Client.PutAsJsonAsync("/api/me/profile", new { userName = a.UserName, bio = (string?)null, link = (string?)null, gender = "Female" });

        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
        var own = await ProfileAsync(a.Client, a.UserName);
        Assert.Equal(Cinelog.Domain.Enums.Gender.Female, own.Gender);
        Assert.NotNull(own.Email);
        var seen = await ProfileAsync(b.Client, a.UserName);
        Assert.Equal((null, null), (seen.Gender, seen.Email));
    }

    [Fact]
    public async Task Rejects_unknown_gender()
    {
        var a = await api.NewUserAsync();
        var response = await a.Client.PutAsJsonAsync("/api/me/profile", new { userName = a.UserName, gender = "Robot" });
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Rejects_bad_link()
    {
        var a = await api.NewUserAsync();
        var response = await a.Client.PutAsJsonAsync("/api/me/profile", new { userName = a.UserName, bio = (string?)null, link = "javascript:alert(1)" });
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Changes_password()
    {
        var a = await api.NewUserAsync();

        var wrong = await a.Client.PutAsJsonAsync("/api/me/password", new { currentPassword = "Səhv12345", newPassword = "YeniParol1" });
        Assert.Equal(HttpStatusCode.BadRequest, wrong.StatusCode);

        var ok = await a.Client.PutAsJsonAsync("/api/me/password", new { currentPassword = "Test12345!", newPassword = "YeniParol1" });
        Assert.Equal(HttpStatusCode.NoContent, ok.StatusCode);

        var login = await api.CreateClient().PostAsJsonAsync("/api/auth/login", new { login = a.UserName, password = "YeniParol1" });
        Assert.Equal(HttpStatusCode.OK, login.StatusCode);
        var old = await api.CreateClient().PostAsJsonAsync("/api/auth/login", new { login = a.UserName, password = "Test12345!" });
        Assert.Equal(HttpStatusCode.Unauthorized, old.StatusCode);
    }

    [Fact]
    public async Task Lists_followers_and_following()
    {
        var (a, b, c) = (await api.NewUserAsync(), await api.NewUserAsync(), await api.NewUserAsync());
        await b.FollowAsync(a);
        await c.FollowAsync(a);
        await a.FollowAsync(b);

        var followers = await ListAsync(c.Client, a.UserName, "followers");
        Assert.Equal(new[] { b.UserName, c.UserName }.Order(), followers.Items.Select(f => f.User.UserName).Order());
        Assert.False(followers.Items.Single(f => f.User.UserName == b.UserName).IsFollowing);   // c → b izləmir
        Assert.Equal([b.UserName], (await ListAsync(c.Client, a.UserName, "following")).Items.Select(f => f.User.UserName));
    }

    [Fact]
    public async Task Lists_user_reviews_and_counts_this_year()
    {
        var a = await api.NewUserAsync();
        var (x, y) = (await api.NewTitleAsync(), await api.NewTitleAsync());
        await a.RateAsync(x.Id, 4, "Əla");
        await a.RateAsync(y.Id, 2);

        var reviews = (await api.CreateClient().GetFromJsonAsync<PagedResult<UserReviewDto>>(
            $"/api/users/{a.UserName}/reviews", CinelogApiFactory.Json))!;
        Assert.Equal((x.Id, "Əla"), (Assert.Single(reviews.Items).Title.Id, reviews.Items[0].Review));
        Assert.Equal(2, (await ProfileAsync(api.CreateClient(), a.UserName)).ThisYearCount);
    }

    [Fact]
    public async Task Match_cards_carry_bio_and_stats()
    {
        var (a, b) = await api.MatchedPairAsync();
        await b.Client.PutAsJsonAsync("/api/me/profile", new { displayName = "B", bio = "Klassika", link = (string?)null });
        await a.FollowAsync(b);

        var match = (await a.Client.GetFromJsonAsync<PagedResult<MatchDto>>("/api/matches", CinelogApiFactory.Json))!
            .Items.Single(m => m.User.UserName == b.UserName);
        Assert.Equal(("Klassika", 5, 1), (match.Bio, match.RatedCount, match.Followers));

        var found = (await a.Client.GetFromJsonAsync<List<UserSearchResultDto>>($"/api/users/search?q={b.UserName}", CinelogApiFactory.Json))!;
        Assert.Equal(("Klassika", 5, 1), (found[0].Bio, found[0].RatedCount, found[0].Followers));
    }
}
