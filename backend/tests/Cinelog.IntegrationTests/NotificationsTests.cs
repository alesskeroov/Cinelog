using System.Net;
using System.Net.Http.Json;
using Cinelog.Application.Common;
using Cinelog.Application.Features.Conversations;
using Cinelog.Application.Features.Notifications;

namespace Cinelog.IntegrationTests;

[Collection(ApiCollection.Name)]
public sealed class NotificationsTests(CinelogApiFactory api)
{
    private static async Task<IReadOnlyList<NotificationDto>> ListAsync(TestUser user) =>
        (await user.Client.GetFromJsonAsync<PagedResult<NotificationDto>>("/api/notifications", CinelogApiFactory.Json))!.Items;

    private static async Task<int> UnreadAsync(TestUser user) =>
        (await user.Client.GetFromJsonAsync<CountsDto>("/api/me/counts", CinelogApiFactory.Json))!.UnreadNotifications;

    private static async Task ReadAllAsync(TestUser user) =>
        Assert.Equal(HttpStatusCode.NoContent, (await user.Client.PostAsync("/api/notifications/read-all", null)).StatusCode);

    [Fact]
    public async Task Follow_creates_notification()
    {
        var (a, b) = (await api.NewUserAsync(), await api.NewUserAsync());
        await a.FollowAsync(b);

        var n = Assert.Single(await ListAsync(b));
        Assert.Equal(("newFollower", a.UserName, false, false), (n.Type, n.Actor.UserName, n.IsRead, n.Actor.IsFollowing));
        Assert.Null(n.ConversationId);
        Assert.Equal(1, await UnreadAsync(b));
        Assert.Empty(await ListAsync(a));
    }

    [Fact]
    public async Task Refollow_does_not_duplicate_and_marks_unread()
    {
        var (a, b) = (await api.NewUserAsync(), await api.NewUserAsync());
        await a.FollowAsync(b);
        await ReadAllAsync(b);
        (await a.Client.DeleteAsync($"/api/users/{b.UserName}/follow")).EnsureSuccessStatusCode();
        await a.FollowAsync(b);

        var n = Assert.Single(await ListAsync(b));
        Assert.False(n.IsRead);
        Assert.Equal(1, await UnreadAsync(b));
    }

    [Fact]
    public async Task Read_all_clears_count()
    {
        var (a, b) = (await api.NewUserAsync(), await api.NewUserAsync());
        await a.FollowAsync(b);
        await ReadAllAsync(b);

        Assert.Equal(0, await UnreadAsync(b));
        Assert.True(Assert.Single(await ListAsync(b)).IsRead);
    }

    [Fact]
    public async Task Blocked_actor_notifications_hidden()
    {
        var (a, b) = (await api.NewUserAsync(), await api.NewUserAsync());
        await a.FollowAsync(b);
        (await b.Client.PostAsync($"/api/users/{a.UserName}/block", null)).EnsureSuccessStatusCode();

        Assert.Empty(await ListAsync(b));
        Assert.Equal(0, await UnreadAsync(b));
    }

    [Fact]
    public async Task Notifications_require_auth_and_are_private()
    {
        var (a, b, c) = (await api.NewUserAsync(), await api.NewUserAsync(), await api.NewUserAsync());
        await a.FollowAsync(b);

        Assert.Equal(HttpStatusCode.Unauthorized, (await api.CreateClient().GetAsync("/api/notifications")).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await api.CreateClient().PostAsync("/api/notifications/read-all", null)).StatusCode);
        Assert.Empty(await ListAsync(c));
    }

    /// <summary>a b-yə mesaj sorğusu göndərir (100% uyğunluq, qarşılıqlı izləmə yox). Söhbətin id-sini qaytarır.</summary>
    private static async Task<Guid> RequestAsync(TestUser from, TestUser to)
    {
        var response = await from.Client.PostAsJsonAsync("/api/conversations", new { userName = to.UserName, body = "Salam" });
        response.EnsureSuccessStatusCode();
        return (await response.Content.ReadFromJsonAsync<ConversationDto>(CinelogApiFactory.Json))!.Id;
    }

    private static async Task SendAsync(TestUser user, Guid conversationId, string body) =>
        (await user.Client.PostAsJsonAsync($"/api/conversations/{conversationId}/messages", new { body })).EnsureSuccessStatusCode();

    [Fact]
    public async Task Reply_to_request_notifies_initiator()
    {
        var (a, b) = await api.MatchedPairAsync();
        var id = await RequestAsync(a, b);
        await SendAsync(b, id, "Salam!");

        var n = Assert.Single(await ListAsync(a));
        Assert.Equal(("requestAccepted", b.UserName, (Guid?)id), (n.Type, n.Actor.UserName, n.ConversationId));
        Assert.Equal(1, await UnreadAsync(a));
    }

    [Fact]
    public async Task Initiator_messages_do_not_create_accepted()
    {
        var (a, b) = await api.MatchedPairAsync();
        var id = await RequestAsync(a, b);
        await SendAsync(a, id, "Yenə salam");

        Assert.DoesNotContain(await ListAsync(a), n => n.Type == "requestAccepted");
        Assert.DoesNotContain(await ListAsync(b), n => n.Type == "requestAccepted");
    }

    [Fact]
    public async Task Accepted_created_once()
    {
        var (a, b) = await api.MatchedPairAsync();
        var id = await RequestAsync(a, b);
        await SendAsync(b, id, "Bir");
        await ReadAllAsync(a);
        await SendAsync(b, id, "İki");

        var n = Assert.Single(await ListAsync(a), x => x.Type == "requestAccepted");
        Assert.True(n.IsRead);
    }

    [Fact]
    public async Task Follow_back_reflected()
    {
        var (a, b) = (await api.NewUserAsync(), await api.NewUserAsync());
        await a.FollowAsync(b);
        await b.FollowAsync(a);

        Assert.True(Assert.Single(await ListAsync(b)).Actor.IsFollowing);
    }
}
