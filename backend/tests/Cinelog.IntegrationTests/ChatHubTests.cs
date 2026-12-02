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
