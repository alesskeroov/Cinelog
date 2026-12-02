using System.Net;
using System.Net.Http.Json;
using Cinelog.Application.Features.Conversations;
using Microsoft.EntityFrameworkCore;

namespace Cinelog.IntegrationTests;

/// <summary>Mesajlaşma v2: film mesajları, redaktə, silmə, ✓ statusu, uyğunluq başlığı.</summary>
[Collection(ApiCollection.Name)]
public sealed class MessagesV2Tests(CinelogApiFactory api)
{
    private static async Task<T> ReadAsync<T>(HttpResponseMessage r) =>
        (await r.Content.ReadFromJsonAsync<T>(CinelogApiFactory.Json))!;

    /// <summary>Qarşılıqlı izləyən iki nəfər + aktiv söhbət.</summary>
    private async Task<(TestUser A, TestUser B, Guid Id)> ActiveAsync()
    {
        var (a, b) = (await api.NewUserAsync(), await api.NewUserAsync());
        await a.FollowAsync(b);
        await b.FollowAsync(a);
        var r = await a.Client.PostAsJsonAsync("/api/conversations", new { userName = b.UserName, body = "Salam" });
        Assert.Equal(HttpStatusCode.Created, r.StatusCode);
        return (a, b, (await ReadAsync<ConversationDto>(r)).Id);
    }

    private static Task<HttpResponseMessage> SendAsync(TestUser u, Guid id, string? body = "Mesaj", Guid? titleId = null) =>
        u.Client.PostAsJsonAsync($"/api/conversations/{id}/messages", new { body, titleId });

    private static async Task<MessageDto> SendOkAsync(TestUser u, Guid id, string? body = "Mesaj", Guid? titleId = null)
    {
        var r = await SendAsync(u, id, body, titleId);
        Assert.Equal(HttpStatusCode.Created, r.StatusCode);
        return await ReadAsync<MessageDto>(r);
    }

    private static async Task<List<MessageDto>> MessagesAsync(TestUser u, Guid id, string query = "") =>
        (await u.Client.GetFromJsonAsync<List<MessageDto>>($"/api/conversations/{id}/messages{query}", CinelogApiFactory.Json))!;

    private static Task<HttpResponseMessage> EditAsync(TestUser u, Guid id, Guid messageId, string body) =>
        u.Client.PatchAsJsonAsync($"/api/conversations/{id}/messages/{messageId}", new { body });

    private static Task<HttpResponseMessage> DeleteAsync(TestUser u, Guid id, Guid messageId) =>
        u.Client.DeleteAsync($"/api/conversations/{id}/messages/{messageId}");

    /// <summary>Saatı dəyişmədən mesajın göndərilmə vaxtını keçmişə çəkir.</summary>
    private Task SetSentAtAsync(Guid messageId, DateTime sentAt) =>
        api.WithDbAsync(db => db.Database.ExecuteSqlInterpolatedAsync(
            $"UPDATE messages SET sent_at = {sentAt} WHERE id = {messageId}"));

    [Fact]
    public async Task Send_film_without_body()
    {
        var (a, b, id) = await ActiveAsync();
        var title = await api.NewTitleAsync();
        await b.RateAsync(title.Id, 4.5m);

        var m = await SendOkAsync(b, id, body: null, titleId: title.Id);
        Assert.Equal("", m.Body);
        Assert.Equal(title.Name, m.Title!.Name);
        Assert.Equal(4.5m, m.Title.SenderRating);

        var seenByA = (await MessagesAsync(a, id)).Last();
        Assert.Equal((title.Id, 4.5m), (seenByA.Title!.Id, seenByA.Title.SenderRating));
    }

    [Fact]
    public async Task Send_empty_without_film_is_400()
    {
        var (a, _, id) = await ActiveAsync();
        Assert.Equal(HttpStatusCode.BadRequest, (await SendAsync(a, id, body: "  ")).StatusCode);
    }

    [Fact]
    public async Task Send_unknown_film_is_404()
    {
        var (a, _, id) = await ActiveAsync();
        Assert.Equal(HttpStatusCode.NotFound, (await SendAsync(a, id, titleId: Guid.NewGuid())).StatusCode);
    }

    [Fact]
    public async Task Edit_own_message()
    {
        var (a, b, id) = await ActiveAsync();
        var m = await SendOkAsync(a, id, "Səhv");

        var r = await EditAsync(a, id, m.Id, "Düz");
        Assert.Equal(HttpStatusCode.OK, r.StatusCode);
        Assert.NotNull((await ReadAsync<MessageDto>(r)).EditedAt);

        var seenByB = (await MessagesAsync(b, id)).Single(x => x.Id == m.Id);
        Assert.Equal(("Düz", false), (seenByB.Body, seenByB.EditedAt is null));
    }

    [Fact]
    public async Task Edit_after_15_minutes_is_409()
    {
        var (a, _, id) = await ActiveAsync();
        var m = await SendOkAsync(a, id);
        await SetSentAtAsync(m.Id, DateTime.UtcNow.AddMinutes(-16));
        Assert.Equal(HttpStatusCode.Conflict, (await EditAsync(a, id, m.Id, "Gec")).StatusCode);
    }

    [Fact]
    public async Task Cannot_edit_or_delete_others_messages()
    {
        var (a, b, id) = await ActiveAsync();
        var m = await SendOkAsync(a, id);
        Assert.Equal(HttpStatusCode.NotFound, (await EditAsync(b, id, m.Id, "Mənimdir")).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await DeleteAsync(b, id, m.Id)).StatusCode);

        // Öz mesajı, amma başqa söhbətin ünvanı ilə
        var (_, _, otherId) = await ActiveAsync();
        Assert.Equal(HttpStatusCode.NotFound, (await EditAsync(a, otherId, m.Id, "x")).StatusCode);
    }

    [Fact]
    public async Task Delete_hides_content()
    {
        var (a, b, id) = await ActiveAsync();
        var title = await api.NewTitleAsync();
        var m = await SendOkAsync(a, id, "Bax", title.Id);

        Assert.Equal(HttpStatusCode.NoContent, (await DeleteAsync(a, id, m.Id)).StatusCode);

        var seenByB = (await MessagesAsync(b, id)).Single(x => x.Id == m.Id);
        Assert.Equal((true, "", (MessageTitleDto?)null), (seenByB.IsDeleted, seenByB.Body, seenByB.Title));
        var list = await b.Client.GetFromJsonAsync<List<ConversationDto>>("/api/conversations?box=inbox", CinelogApiFactory.Json);
        Assert.True(list!.Single(c => c.Id == id).LastMessage!.IsDeleted);
    }

    [Fact]
    public async Task Delete_is_idempotent()
    {
        var (a, _, id) = await ActiveAsync();
        var m = await SendOkAsync(a, id);
        Assert.Equal(HttpStatusCode.NoContent, (await DeleteAsync(a, id, m.Id)).StatusCode);
        Assert.Equal(HttpStatusCode.NoContent, (await DeleteAsync(a, id, m.Id)).StatusCode);
        Assert.Equal(HttpStatusCode.Conflict, (await EditAsync(a, id, m.Id, "x")).StatusCode);
    }

    [Fact]
    public async Task Delete_does_not_reset_request_limit()
    {
        var (a, b) = await api.MatchedPairAsync();
        var r = await a.Client.PostAsJsonAsync("/api/conversations", new { userName = b.UserName, body = "1" });
        var id = (await ReadAsync<ConversationDto>(r)).Id;
        await SendOkAsync(a, id, "2");
        var third = await SendOkAsync(a, id, "3");

        Assert.Equal(HttpStatusCode.NoContent, (await DeleteAsync(a, id, third.Id)).StatusCode);
        Assert.Equal(HttpStatusCode.Conflict, (await SendAsync(a, id, "4")).StatusCode);
    }

    [Fact]
    public async Task Status_seen_after_other_reads()
    {
        var (a, b, id) = await ActiveAsync();
        var m = await SendOkAsync(a, id);
        Assert.Equal("sent", m.Status);

        (await b.Client.PostAsync($"/api/conversations/{id}/read", null)).EnsureSuccessStatusCode();

        var mine = (await MessagesAsync(a, id)).Single(x => x.Id == m.Id);
        Assert.Equal("seen", mine.Status);
        Assert.Null((await MessagesAsync(b, id)).Single(x => x.Id == m.Id).Status);   // qarşı tərəfin mesajında status yoxdur
    }

    [Fact]
    public async Task Status_hidden_in_request()
    {
        var (a, b) = await api.MatchedPairAsync();
        var r = await a.Client.PostAsJsonAsync("/api/conversations", new { userName = b.UserName, body = "Salam" });
        var id = (await ReadAsync<ConversationDto>(r)).Id;

        (await b.Client.PostAsync($"/api/conversations/{id}/read", null)).EnsureSuccessStatusCode();

        Assert.All(await MessagesAsync(a, id), m => Assert.Equal("sent", m.Status));
    }

    [Fact]
    public async Task Paging_keeps_same_timestamp_messages()
    {
        var (a, b, id) = await ActiveAsync();
        var sent = new List<MessageDto>();
        for (var i = 0; i < 52; i++) sent.Add(await SendOkAsync(i % 2 == 0 ? a : b, id, $"m{i}"));

        // Səhifə sərhədindəki mesajlar eyni anda göndərilib
        var same = DateTime.UtcNow.AddMinutes(-1);
        foreach (var m in sent.Take(4)) await SetSentAtAsync(m.Id, same);

        var first = await MessagesAsync(a, id);
        Assert.Equal(50, first.Count);
        var oldest = first[0];
        var older = await MessagesAsync(a, id, $"?before={Uri.EscapeDataString(oldest.SentAt.ToString("O"))}&beforeId={oldest.Id}");

        var all = older.Concat(first).Select(m => m.Id).ToList();
        Assert.Equal(53, all.Count);                 // "Salam" + 52
        Assert.Equal(all.Count, all.Distinct().Count());
    }

    [Fact]
    public async Task Match_returns_percent_and_titles()
    {
        var (a, b) = await api.MatchedPairAsync();
        var r = await a.Client.PostAsJsonAsync("/api/conversations", new { userName = b.UserName, body = "Salam" });
        var id = (await ReadAsync<ConversationDto>(r)).Id;

        var match = (await b.Client.GetFromJsonAsync<ConversationMatchDto>($"/api/conversations/{id}/match", CinelogApiFactory.Json))!;
        Assert.True(match.Percent >= 50);
        Assert.Equal(5, match.SharedCount);
        Assert.Equal(4, match.Titles.Count);

        var stranger = await api.NewUserAsync();
        Assert.Equal(HttpStatusCode.NotFound, (await stranger.Client.GetAsync($"/api/conversations/{id}/match")).StatusCode);
    }

    [Fact]
    public async Task Preview_shows_title_name()
    {
        var (a, b, id) = await ActiveAsync();
        var title = await api.NewTitleAsync();
        await SendOkAsync(a, id, body: null, titleId: title.Id);

        var list = await b.Client.GetFromJsonAsync<List<ConversationDto>>("/api/conversations?box=inbox", CinelogApiFactory.Json);
        Assert.Equal(title.Name, list!.Single(c => c.Id == id).LastMessage!.TitleName);
    }
}
