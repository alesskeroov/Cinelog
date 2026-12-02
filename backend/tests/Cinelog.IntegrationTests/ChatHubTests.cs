using System.Net.Http.Json;
using Cinelog.Application.Features.Conversations;
using Microsoft.AspNetCore.Http.Connections;
using Microsoft.AspNetCore.SignalR.Client;

namespace Cinelog.IntegrationTests;

[Collection(ApiCollection.Name)]
public sealed class ChatHubTests(CinelogApiFactory api)
{
    private HubConnection Connect(TestUser user) =>
        new HubConnectionBuilder()
            .WithUrl(new Uri(api.Server.BaseAddress, "/hubs/chat"), o =>
            {
                o.HttpMessageHandlerFactory = _ => api.Server.CreateHandler();
                o.Transports = HttpTransportType.LongPolling;   // test serverində WebSocket yoxdur
                o.AccessTokenProvider = () => Task.FromResult(user.Client.DefaultRequestHeaders.Authorization?.Parameter);
            })
            .Build();

    [Fact]
    public async Task Recipient_receives_message_in_real_time()
    {
        var (a, b) = (await api.NewUserAsync(), await api.NewUserAsync());
        await a.FollowAsync(b);
        await b.FollowAsync(a);
        var received = new TaskCompletionSource<MessageDto>(TaskCreationOptions.RunContinuationsAsynchronously);
        var counts = new TaskCompletionSource(TaskCreationOptions.RunContinuationsAsynchronously);

        await using var hub = Connect(b);
        hub.On<MessageDto>("messageReceived", m => received.TrySetResult(m));
        hub.On("countsChanged", () => counts.TrySetResult());
        await hub.StartAsync();

        (await a.Client.PostAsJsonAsync("/api/conversations", new { userName = b.UserName, body = "Canlı salam" })).EnsureSuccessStatusCode();

        var message = await received.Task.WaitAsync(TimeSpan.FromSeconds(10));
        Assert.Equal(("Canlı salam", a.UserName, false), (message.Body, message.SenderUserName, message.IsMine));
        await counts.Task.WaitAsync(TimeSpan.FromSeconds(10));
    }

    [Fact]
    public async Task Follow_triggers_counts_changed()
    {
        var (a, b) = (await api.NewUserAsync(), await api.NewUserAsync());
        var counts = new TaskCompletionSource(TaskCreationOptions.RunContinuationsAsynchronously);

        await using var hub = Connect(b);
        hub.On("countsChanged", () => counts.TrySetResult());
        await hub.StartAsync();

        await a.FollowAsync(b);
        await counts.Task.WaitAsync(TimeSpan.FromSeconds(10));
    }

    // --- Mesajlaşma v2: yazır, onlayn, çatdı, görüldü ---

    private static TimeSpan Wait => TimeSpan.FromSeconds(10);

    private static async Task<Guid> StartActiveAsync(TestUser a, TestUser b)
    {
        await a.FollowAsync(b);
        await b.FollowAsync(a);
        var r = await a.Client.PostAsJsonAsync("/api/conversations", new { userName = b.UserName, body = "Salam" });
        r.EnsureSuccessStatusCode();
        return (await r.Content.ReadFromJsonAsync<ConversationDto>(CinelogApiFactory.Json))!.Id;
    }

    private static async Task<MessageDto> SendAsync(TestUser u, Guid id, string body = "Mesaj")
    {
        var r = await u.Client.PostAsJsonAsync($"/api/conversations/{id}/messages", new { body });
        r.EnsureSuccessStatusCode();
        return (await r.Content.ReadFromJsonAsync<MessageDto>(CinelogApiFactory.Json))!;
    }

    private static async Task<ConversationDto> GetAsync(TestUser u, Guid id) =>
        (await u.Client.GetFromJsonAsync<ConversationDto>($"/api/conversations/{id}", CinelogApiFactory.Json))!;

    /// <summary>Hadisə gəlmədiyini yoxlamaq üçün: qısa gözləmədən sonra hələ də boşdur.</summary>
    private static async Task AssertNoEventAsync(Task task)
    {
        await Task.Delay(TimeSpan.FromSeconds(1));
        Assert.False(task.IsCompleted);
    }

    [Fact]
    public async Task Typing_reaches_other_in_active_conversation()
    {
        var (a, b) = (await api.NewUserAsync(), await api.NewUserAsync());
        var id = await StartActiveAsync(a, b);
        var typing = new TaskCompletionSource<Guid>(TaskCreationOptions.RunContinuationsAsynchronously);

        await using var hubB = Connect(b);
        hubB.On<Guid>("typing", c => typing.TrySetResult(c));
        await hubB.StartAsync();
        await using var hubA = Connect(a);
        await hubA.StartAsync();

        await hubA.InvokeAsync("Typing", id);
        Assert.Equal(id, await typing.Task.WaitAsync(Wait));
    }

    [Fact]
    public async Task Typing_not_sent_in_request_or_when_blocked()
    {
        var (a, b) = await api.MatchedPairAsync();
        var r = await a.Client.PostAsJsonAsync("/api/conversations", new { userName = b.UserName, body = "Salam" });
        var requestId = (await r.Content.ReadFromJsonAsync<ConversationDto>(CinelogApiFactory.Json))!.Id;
        var (c, d) = (await api.NewUserAsync(), await api.NewUserAsync());
        var blockedId = await StartActiveAsync(c, d);
        (await d.Client.PostAsync($"/api/users/{c.UserName}/block", null)).EnsureSuccessStatusCode();

        var typingB = new TaskCompletionSource(TaskCreationOptions.RunContinuationsAsynchronously);
        var typingD = new TaskCompletionSource(TaskCreationOptions.RunContinuationsAsynchronously);
        await using var hubB = Connect(b);
        hubB.On<Guid>("typing", _ => typingB.TrySetResult());
        await hubB.StartAsync();
        await using var hubD = Connect(d);
        hubD.On<Guid>("typing", _ => typingD.TrySetResult());
        await hubD.StartAsync();
        await using var hubA = Connect(a);
        await hubA.StartAsync();
        await using var hubC = Connect(c);
        await hubC.StartAsync();

        await hubA.InvokeAsync("Typing", requestId);
        await hubC.InvokeAsync("Typing", blockedId);
        await AssertNoEventAsync(typingB.Task);
        await AssertNoEventAsync(typingD.Task);
    }

    [Fact]
    public async Task Presence_changes_reach_active_partner()
    {
        var (a, b) = (await api.NewUserAsync(), await api.NewUserAsync());
        var id = await StartActiveAsync(a, b);
        var online = new TaskCompletionSource<(string, bool)>(TaskCreationOptions.RunContinuationsAsynchronously);
        var offline = new TaskCompletionSource<(string, bool)>(TaskCreationOptions.RunContinuationsAsynchronously);

        await using var hubB = Connect(b);
        hubB.On<string, bool>("presenceChanged", (user, isOnline) =>
            (isOnline ? online : offline).TrySetResult((user, isOnline)));
        await hubB.StartAsync();

        var hubA = Connect(a);
        await hubA.StartAsync();
        Assert.Equal((a.UserName, true), await online.Task.WaitAsync(Wait));
        Assert.True((await GetAsync(b, id)).OtherOnline);

        await hubA.DisposeAsync();
        Assert.Equal((a.UserName, false), await offline.Task.WaitAsync(Wait));
        Assert.False((await GetAsync(b, id)).OtherOnline);
    }

    [Fact]
    public async Task Request_hides_online()
    {
        var (a, b) = await api.MatchedPairAsync();
        var r = await a.Client.PostAsJsonAsync("/api/conversations", new { userName = b.UserName, body = "Salam" });
        var id = (await r.Content.ReadFromJsonAsync<ConversationDto>(CinelogApiFactory.Json))!.Id;

        await using var hubB = Connect(b);
        await hubB.StartAsync();
        Assert.False((await GetAsync(a, id)).OtherOnline);
    }

    [Fact]
    public async Task Delivered_on_connect()
    {
        var (a, b) = (await api.NewUserAsync(), await api.NewUserAsync());
        var id = await StartActiveAsync(a, b);
        var m = await SendAsync(a, id);
        Assert.Equal("sent", m.Status);

        var delivered = new TaskCompletionSource<Guid>(TaskCreationOptions.RunContinuationsAsynchronously);
        await using var hubA = Connect(a);
        hubA.On<Guid, DateTime>("messagesDelivered", (c, _) => delivered.TrySetResult(c));
        await hubA.StartAsync();

        await using var hubB = Connect(b);
        await hubB.StartAsync();

        Assert.Equal(id, await delivered.Task.WaitAsync(Wait));
        var mine = (await a.Client.GetFromJsonAsync<List<MessageDto>>($"/api/conversations/{id}/messages", CinelogApiFactory.Json))!;
        Assert.Equal("delivered", mine.Single(x => x.Id == m.Id).Status);
    }

    [Fact]
    public async Task Delivered_immediately_when_online()
    {
        var (a, b) = (await api.NewUserAsync(), await api.NewUserAsync());
        var id = await StartActiveAsync(a, b);
        await using var hubB = Connect(b);
        await hubB.StartAsync();

        Assert.Equal("delivered", (await SendAsync(a, id)).Status);
    }

    [Fact]
    public async Task Read_event_reaches_sender()
    {
        var (a, b) = (await api.NewUserAsync(), await api.NewUserAsync());
        var id = await StartActiveAsync(a, b);
        var read = new TaskCompletionSource<Guid>(TaskCreationOptions.RunContinuationsAsynchronously);
        await using var hubA = Connect(a);
        hubA.On<Guid, DateTime>("messagesRead", (c, _) => read.TrySetResult(c));
        await hubA.StartAsync();

        (await b.Client.PostAsync($"/api/conversations/{id}/read", null)).EnsureSuccessStatusCode();
        Assert.Equal(id, await read.Task.WaitAsync(Wait));
    }

    [Fact]
    public async Task Hub_requires_token()
    {
        await using var hub = new HubConnectionBuilder()
            .WithUrl(new Uri(api.Server.BaseAddress, "/hubs/chat"), o =>
            {
                o.HttpMessageHandlerFactory = _ => api.Server.CreateHandler();
                o.Transports = HttpTransportType.LongPolling;
            })
            .Build();

        await Assert.ThrowsAnyAsync<Exception>(() => hub.StartAsync());
    }
}
