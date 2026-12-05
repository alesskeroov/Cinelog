using System.Net;
using System.Net.Http.Json;
using Cinelog.Application.Common;
using Cinelog.Application.Features.Likes;
using Cinelog.Application.Features.Titles;
using Cinelog.Application.Features.Users;
using Cinelog.Application.Features.Lists;
using Microsoft.EntityFrameworkCore;

namespace Cinelog.IntegrationTests;

[Collection(ApiCollection.Name)]
public sealed class LikesTests(CinelogApiFactory api)
{
    private static async Task<HttpStatusCode> PutAsync(TestUser user, string path) =>
        (await user.Client.PutAsync($"/api/me/likes/{path}", null)).StatusCode;

    private static async Task<HttpStatusCode> DeleteAsync(TestUser user, string path) =>
        (await user.Client.DeleteAsync($"/api/me/likes/{path}")).StatusCode;

    private static async Task<bool> TitleLikedAsync(TestUser user, Guid titleId) =>
        (await user.Client.GetFromJsonAsync<LikeStatusDto>($"/api/me/likes/titles/{titleId}", CinelogApiFactory.Json))!.Liked;

    private static async Task<Guid> NewListAsync(TestUser owner, Guid titleId, bool isPublic = true)
    {
        var response = await owner.Client.PostAsJsonAsync("/api/lists", new
        {
            name = "Top", description = (string?)null, isPublic,
            items = new[] { new { titleId, note = (string?)null } },
        });
        response.EnsureSuccessStatusCode();
        return (await response.Content.ReadFromJsonAsync<ListDetailsDto>(CinelogApiFactory.Json))!.Id;
    }

    private async Task<int> CountAsync(Func<Cinelog.Infrastructure.Persistence.AppDbContext, Task<int>> query)
    {
        var result = 0;
        await api.WithDbAsync(async db => result = await query(db));
        return result;
    }

    [Fact]
    public async Task Title_like_and_unlike_are_idempotent()
    {
        var a = await api.NewUserAsync();
        var t = await api.NewTitleAsync();

        Assert.False(await TitleLikedAsync(a, t.Id));
        Assert.Equal(HttpStatusCode.NoContent, await PutAsync(a, $"titles/{t.Id}"));
        Assert.Equal(HttpStatusCode.NoContent, await PutAsync(a, $"titles/{t.Id}"));
        Assert.True(await TitleLikedAsync(a, t.Id));

        Assert.Equal(HttpStatusCode.NoContent, await DeleteAsync(a, $"titles/{t.Id}"));
        Assert.Equal(HttpStatusCode.NoContent, await DeleteAsync(a, $"titles/{t.Id}"));
        Assert.False(await TitleLikedAsync(a, t.Id));
    }

    [Fact]
    public async Task Liking_unknown_targets_is_not_found()
    {
        var a = await api.NewUserAsync();
        Assert.Equal(HttpStatusCode.NotFound, await PutAsync(a, $"titles/{Guid.NewGuid()}"));
        Assert.Equal(HttpStatusCode.NotFound, await PutAsync(a, $"reviews/{Guid.NewGuid()}"));
        Assert.Equal(HttpStatusCode.NotFound, await PutAsync(a, $"lists/{Guid.NewGuid()}"));
    }

    [Fact]
    public async Task Review_like_is_idempotent_and_removable()
    {
        var (a, b) = (await api.NewUserAsync(), await api.NewUserAsync());
        var t = await api.NewTitleAsync();
        var logId = await a.RateAsync(t.Id, 4, "Əla film");

        Assert.Equal(HttpStatusCode.NoContent, await PutAsync(b, $"reviews/{logId}"));
        Assert.Equal(HttpStatusCode.NoContent, await PutAsync(b, $"reviews/{logId}"));
        Assert.Equal(1, await CountAsync(db => db.ReviewLikes.CountAsync(l => l.LogEntryId == logId)));

        Assert.Equal(HttpStatusCode.NoContent, await DeleteAsync(b, $"reviews/{logId}"));
        Assert.Equal(0, await CountAsync(db => db.ReviewLikes.CountAsync(l => l.LogEntryId == logId)));
    }

    [Fact]
    public async Task Log_without_review_text_cannot_be_liked()
    {
        var (a, b) = (await api.NewUserAsync(), await api.NewUserAsync());
        var logId = await a.RateAsync((await api.NewTitleAsync()).Id, 4);

        Assert.Equal(HttpStatusCode.NotFound, await PutAsync(b, $"reviews/{logId}"));
    }

    [Fact]
    public async Task Own_review_and_own_list_cannot_be_liked()
    {
        var a = await api.NewUserAsync();
        var t = await api.NewTitleAsync();
        var logId = await a.RateAsync(t.Id, 4, "Mənim rəyim");
        var listId = await NewListAsync(a, t.Id);

        Assert.Equal(HttpStatusCode.BadRequest, await PutAsync(a, $"reviews/{logId}"));
        Assert.Equal(HttpStatusCode.BadRequest, await PutAsync(a, $"lists/{listId}"));
    }

    [Fact]
    public async Task List_like_works_and_private_list_is_not_found()
    {
        var (a, b) = (await api.NewUserAsync(), await api.NewUserAsync());
        var t = await api.NewTitleAsync();
        var publicList = await NewListAsync(a, t.Id);
        var privateList = await NewListAsync(a, t.Id, isPublic: false);

        Assert.Equal(HttpStatusCode.NoContent, await PutAsync(b, $"lists/{publicList}"));
        Assert.Equal(HttpStatusCode.NoContent, await PutAsync(b, $"lists/{publicList}"));
        Assert.Equal(1, await CountAsync(db => db.ListLikes.CountAsync(l => l.ListId == publicList)));
        Assert.Equal(HttpStatusCode.NotFound, await PutAsync(b, $"lists/{privateList}"));
    }

    [Fact]
    public async Task Blocked_users_cannot_like_each_others_reviews_or_lists()
    {
        var (a, b) = (await api.NewUserAsync(), await api.NewUserAsync());
        var t = await api.NewTitleAsync();
        var logId = await a.RateAsync(t.Id, 4, "Rəy");
        var listId = await NewListAsync(a, t.Id);
        (await a.Client.PostAsync($"/api/users/{b.UserName}/block", null)).EnsureSuccessStatusCode();

        Assert.Equal(HttpStatusCode.NotFound, await PutAsync(b, $"reviews/{logId}"));
        Assert.Equal(HttpStatusCode.NotFound, await PutAsync(b, $"lists/{listId}"));
    }

    [Fact]
    public async Task Deleting_a_list_removes_its_likes()
    {
        var (a, b) = (await api.NewUserAsync(), await api.NewUserAsync());
        var listId = await NewListAsync(a, (await api.NewTitleAsync()).Id);
        await PutAsync(b, $"lists/{listId}");

        (await a.Client.DeleteAsync($"/api/lists/{listId}")).EnsureSuccessStatusCode();

        Assert.Equal(0, await CountAsync(db => db.ListLikes.CountAsync(l => l.ListId == listId)));
    }

    [Fact]
    public async Task Guests_cannot_like()
    {
        var t = await api.NewTitleAsync();
        Assert.Equal(HttpStatusCode.Unauthorized, (await api.CreateClient().PutAsync($"/api/me/likes/titles/{t.Id}", null)).StatusCode);
    }
    [Fact]
    public async Task Review_lists_show_like_count_and_my_like()
    {
        var (a, b, c) = (await api.NewUserAsync(), await api.NewUserAsync(), await api.NewUserAsync());
        var t = await api.NewTitleAsync();
        var logId = await a.RateAsync(t.Id, 4, "Rəy");
        await PutAsync(b, $"reviews/{logId}");
        await PutAsync(c, $"reviews/{logId}");

        var forB = (await b.Client.GetFromJsonAsync<PagedResult<ReviewDto>>($"/api/titles/{t.Id}/reviews", CinelogApiFactory.Json))!.Items.Single();
        Assert.Equal(2, forB.LikeCount);
        Assert.True(forB.LikedByMe);

        var forGuest = (await api.CreateClient().GetFromJsonAsync<PagedResult<UserReviewDto>>($"/api/users/{a.UserName}/reviews", CinelogApiFactory.Json))!.Items.Single();
        Assert.Equal(2, forGuest.LikeCount);
        Assert.False(forGuest.LikedByMe);
    }

    [Fact]
    public async Task Lists_show_like_count_and_my_like()
    {
        var (a, b) = (await api.NewUserAsync(), await api.NewUserAsync());
        var listId = await NewListAsync(a, (await api.NewTitleAsync()).Id);
        await PutAsync(b, $"lists/{listId}");

        var details = (await b.Client.GetFromJsonAsync<ListDetailsDto>($"/api/lists/{listId}", CinelogApiFactory.Json))!;
        Assert.Equal(1, details.LikeCount);
        Assert.True(details.LikedByMe);

        var card = (await api.CreateClient().GetFromJsonAsync<PagedResult<ListSummaryDto>>($"/api/users/{a.UserName}/lists", CinelogApiFactory.Json))!.Items.Single();
        Assert.Equal(1, card.LikeCount);
    }

    [Fact]
    public async Task Title_stats_count_likes()
    {
        var (a, b) = (await api.NewUserAsync(), await api.NewUserAsync());
        var t = await api.NewTitleAsync();
        await PutAsync(a, $"titles/{t.Id}");
        await PutAsync(b, $"titles/{t.Id}");

        var stats = (await api.CreateClient().GetFromJsonAsync<TitleStatsDto>($"/api/titles/{t.Id}/stats", CinelogApiFactory.Json))!;
        Assert.Equal(2, stats.LikeCount);
    }

    [Fact]
    public async Task Liked_films_are_newest_first_public_and_hidden_when_blocked()
    {
        var (a, b) = (await api.NewUserAsync(), await api.NewUserAsync());
        var t = await api.NewTitlesAsync(2);
        await PutAsync(a, $"titles/{t[0]}");
        await PutAsync(a, $"titles/{t[1]}");

        var page = (await api.CreateClient().GetFromJsonAsync<PagedResult<LikedTitleDto>>($"/api/users/{a.UserName}/likes/films", CinelogApiFactory.Json))!;
        Assert.Equal([t[1], t[0]], page.Items.Select(i => i.Title.Id));

        (await a.Client.PostAsync($"/api/users/{b.UserName}/block", null)).EnsureSuccessStatusCode();
        Assert.Equal(HttpStatusCode.NotFound, (await b.Client.GetAsync($"/api/users/{a.UserName}/likes/films")).StatusCode);
    }
}
