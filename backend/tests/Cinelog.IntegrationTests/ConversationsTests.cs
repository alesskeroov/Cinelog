using System.Net;
using System.Net.Http.Json;
using Cinelog.Application.Common;
using Cinelog.Application.Features.Conversations;
using Cinelog.Application.Features.Matching;
using Cinelog.Application.Features.Users;
using Cinelog.Domain.Enums;

namespace Cinelog.IntegrationTests;

[Collection(ApiCollection.Name)]
public sealed class ConversationsTests(CinelogApiFactory api)
{
    private static Task<HttpResponseMessage> StartAsync(TestUser from, TestUser to, string body = "Salam!") =>
        from.Client.PostAsJsonAsync("/api/conversations", new { userName = to.UserName, body });

    private static async Task<ConversationDto> StartOkAsync(TestUser from, TestUser to, string body = "Salam!")
    {
        var response = await StartAsync(from, to, body);
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        return (await response.Content.ReadFromJsonAsync<ConversationDto>(CinelogApiFactory.Json))!;
    }

    private static Task<HttpResponseMessage> SendAsync(TestUser user, Guid id, string body = "Mesaj") =>
        user.Client.PostAsJsonAsync($"/api/conversations/{id}/messages", new { body });

    private static async Task<List<ConversationDto>> BoxAsync(TestUser user, string box) =>
        (await user.Client.GetFromJsonAsync<List<ConversationDto>>($"/api/conversations?box={box}", CinelogApiFactory.Json))!;

    private static async Task<List<MessageDto>> MessagesAsync(TestUser user, Guid id) =>
        (await user.Client.GetFromJsonAsync<List<MessageDto>>($"/api/conversations/{id}/messages", CinelogApiFactory.Json))!;

    private static async Task<CountsDto> CountsAsync(TestUser user) =>
        (await user.Client.GetFromJsonAsync<CountsDto>("/api/me/counts", CinelogApiFactory.Json))!;

    [Fact]
    public async Task Request_needs_enough_match()
    {
        var (a, b) = (await api.NewUserAsync(), await api.NewUserAsync());
        Assert.Equal(HttpStatusCode.Conflict, (await StartAsync(a, b)).StatusCode);
    }

    [Fact]
    public async Task Request_allows_three_messages_until_reply()
    {
        var (a, b) = await api.MatchedPairAsync();

        var conv = await StartOkAsync(a, b);
        Assert.Equal((ConversationStatus.Request, true, 2), (conv.Status, conv.IsInitiator, conv.RequestMessagesLeft!.Value));
        Assert.Equal(HttpStatusCode.Created, (await SendAsync(a, conv.Id)).StatusCode);
        Assert.Equal(HttpStatusCode.Created, (await SendAsync(a, conv.Id)).StatusCode);
        Assert.Equal(HttpStatusCode.Conflict, (await SendAsync(a, conv.Id)).StatusCode);

        Assert.Contains(await BoxAsync(a, "inbox"), c => c.Id == conv.Id);          // göndərən: gələnlərdə
        Assert.Contains(await BoxAsync(b, "requests"), c => c.Id == conv.Id);       // qəbul edən: sorğularda
        Assert.DoesNotContain(await BoxAsync(b, "inbox"), c => c.Id == conv.Id);
        Assert.Equal(1, (await CountsAsync(b)).PendingRequests);
    }

    [Fact]
    public async Task Reply_activates_and_lifts_limit()
    {
        var (a, b) = await api.MatchedPairAsync();
        var conv = await StartOkAsync(a, b);

        Assert.Equal(HttpStatusCode.Created, (await SendAsync(b, conv.Id, "Salam, necəsən?")).StatusCode);
        for (var i = 0; i < 4; i++) Assert.Equal(HttpStatusCode.Created, (await SendAsync(a, conv.Id)).StatusCode);

        var active = Assert.Single(await BoxAsync(b, "inbox"), c => c.Id == conv.Id);
        Assert.Equal(ConversationStatus.Active, active.Status);
        Assert.Null(active.RequestMessagesLeft);
    }

    [Fact]
    public async Task Mutual_follow_opens_chat_without_match()
    {
        var (a, b) = (await api.NewUserAsync(), await api.NewUserAsync());
        await a.FollowAsync(b);
        await b.FollowAsync(a);

        Assert.Equal(ConversationStatus.Active, (await StartOkAsync(a, b)).Status);
    }

    [Fact]
    public async Task Declined_request_hides_later_messages_from_recipient()
    {
        var (a, b) = await api.MatchedPairAsync();
        var conv = await StartOkAsync(a, b, "Birinci");

        Assert.Equal(HttpStatusCode.NoContent, (await b.Client.DeleteAsync($"/api/conversations/{conv.Id}")).StatusCode);
        Assert.Empty(await BoxAsync(b, "requests"));
        Assert.Equal(HttpStatusCode.Created, (await SendAsync(a, conv.Id, "Gizli")).StatusCode);   // göndərən heç nə bilmir

        // Qəbul edən sonradan özü yazır → eyni söhbət açılır, gizli mesaj görünmür
        var reopened = await StartOkAsync(b, a, "Bağışla, indi gördüm");
        Assert.Equal(conv.Id, reopened.Id);
        Assert.DoesNotContain(await MessagesAsync(b, conv.Id), m => m.Body == "Gizli");
        Assert.Contains(await MessagesAsync(a, conv.Id), m => m.Body == "Gizli");
    }

    [Fact]
    public async Task Unread_count_and_read_marker()
    {
        var (a, b) = (await api.NewUserAsync(), await api.NewUserAsync());
        await a.FollowAsync(b);
        await b.FollowAsync(a);
        var conv = await StartOkAsync(a, b);
        await SendAsync(a, conv.Id);

        Assert.Equal(2, (await CountsAsync(b)).UnreadMessages);
        Assert.Equal(0, (await CountsAsync(a)).UnreadMessages);

        Assert.Equal(HttpStatusCode.NoContent, (await b.Client.PostAsync($"/api/conversations/{conv.Id}/read", null)).StatusCode);
        Assert.Equal(0, (await CountsAsync(b)).UnreadMessages);
    }

    [Fact]
    public async Task Outsider_gets_404()
    {
        var (a, b) = await api.MatchedPairAsync();
        var outsider = await api.NewUserAsync();
        var conv = await StartOkAsync(a, b);

        Assert.Equal(HttpStatusCode.NotFound, (await outsider.Client.GetAsync($"/api/conversations/{conv.Id}/messages")).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await SendAsync(outsider, conv.Id)).StatusCode);
    }

    [Fact]
    public async Task Block_hides_everything_both_ways()
    {
        var (a, b) = await api.MatchedPairAsync();
        await a.FollowAsync(b);
        await b.FollowAsync(a);
        var conv = await StartOkAsync(a, b);
        var title = await api.NewTitleAsync();
        await b.RateAsync(title.Id, 4, "B-nin rəyi");

        Assert.Equal(HttpStatusCode.NoContent, (await a.Client.PostAsync($"/api/users/{b.UserName}/block", null)).StatusCode);

        Assert.Equal(HttpStatusCode.NotFound, (await b.Client.GetAsync($"/api/users/{a.UserName}")).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await a.Client.GetAsync($"/api/users/{b.UserName}")).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await SendAsync(b, conv.Id)).StatusCode);
        Assert.Empty(await BoxAsync(a, "inbox"));
        var matches = (await a.Client.GetFromJsonAsync<PagedResult<MatchDto>>("/api/matches", CinelogApiFactory.Json))!;
        Assert.DoesNotContain(matches.Items, m => m.User.UserName == b.UserName);
        var reviews = (await a.Client.GetFromJsonAsync<PagedResult<Cinelog.Application.Features.Titles.ReviewDto>>(
            $"/api/titles/{title.Id}/reviews", CinelogApiFactory.Json))!;
        Assert.Empty(reviews.Items);

        // Blokdan çıxanda profil yenidən görünür, izləmələr isə qayıtmır
        Assert.Equal(HttpStatusCode.NoContent, (await a.Client.DeleteAsync($"/api/users/{b.UserName}/block")).StatusCode);
        var profile = (await a.Client.GetFromJsonAsync<ProfileDto>($"/api/users/{b.UserName}", CinelogApiFactory.Json))!;
        Assert.Equal((false, false), (profile.IsFollowing!.Value, profile.FollowsYou!.Value));
    }

    [Fact]
    public async Task Profile_says_whether_messaging_is_possible()
    {
        var (a, b) = await api.MatchedPairAsync();
        var stranger = await api.NewUserAsync();

        var matched = (await a.Client.GetFromJsonAsync<ProfileDto>($"/api/users/{b.UserName}", CinelogApiFactory.Json))!;
        Assert.True(matched.CanMessage);
        Assert.Null(matched.ConversationId);
        Assert.False((await a.Client.GetFromJsonAsync<ProfileDto>($"/api/users/{stranger.UserName}", CinelogApiFactory.Json))!.CanMessage);

        var conv = await StartOkAsync(a, b);
        Assert.Equal(conv.Id, (await a.Client.GetFromJsonAsync<ProfileDto>($"/api/users/{b.UserName}", CinelogApiFactory.Json))!.ConversationId);
    }

    [Fact]
    public async Task Report_is_saved()
    {
        var (a, b) = (await api.NewUserAsync(), await api.NewUserAsync());

        var response = await a.Client.PostAsJsonAsync("/api/reports", new { userName = b.UserName, reason = "Spam", note = "Reklam" });

        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
    }
}
