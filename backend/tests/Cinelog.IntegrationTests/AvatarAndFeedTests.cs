using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using Cinelog.Application.Common;
using Cinelog.Application.Features.Feed;
using Cinelog.Application.Features.Users;

namespace Cinelog.IntegrationTests;

[Collection(ApiCollection.Name)]
public sealed class AvatarAndFeedTests(CinelogApiFactory api)
{
    // Kiçik, amma düzgün başlıqlı fayllar (server faylın "sehrli baytlarını" yoxlayır)
    private static readonly byte[] Png = [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 1, 2, 3, 4];
    private static readonly byte[] Webp = [.. "RIFF"u8, 0, 0, 0, 0, .. "WEBP"u8, 1, 2, 3];

    private static Task<HttpResponseMessage> UploadAsync(TestUser user, byte[] bytes, string contentType, string name = "a.png")
    {
        var content = new MultipartFormDataContent();
        var file = new ByteArrayContent(bytes);
        file.Headers.ContentType = new MediaTypeHeaderValue(contentType);
        content.Add(file, "file", name);
        return user.Client.PostAsync("/api/me/avatar", content);
    }

    private static async Task<ProfileDto> ProfileAsync(HttpClient client, string userName) =>
        (await client.GetFromJsonAsync<ProfileDto>($"/api/users/{userName}", CinelogApiFactory.Json))!;

    [Fact]
    public async Task Uploads_serves_and_deletes_avatar()
    {
        var a = await api.NewUserAsync();

        var response = await UploadAsync(a, Png, "image/png");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var url = (await ProfileAsync(a.Client, a.UserName)).AvatarUrl;
        Assert.NotNull(url);
        Assert.StartsWith("/uploads/avatars/", url);

        var image = await api.CreateClient().GetAsync(url);
        Assert.Equal(HttpStatusCode.OK, image.StatusCode);
        Assert.Equal(Png, await image.Content.ReadAsByteArrayAsync());

        // Yenisi köhnəni əvəz edir, köhnə fayl silinir
        Assert.Equal(HttpStatusCode.OK, (await UploadAsync(a, Webp, "image/webp", "b.webp")).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await api.CreateClient().GetAsync(url)).StatusCode);

        Assert.Equal(HttpStatusCode.NoContent, (await a.Client.DeleteAsync("/api/me/avatar")).StatusCode);
        Assert.Null((await ProfileAsync(a.Client, a.UserName)).AvatarUrl);
    }

    [Fact]
    public async Task Rejects_non_images_and_large_files()
    {
        var a = await api.NewUserAsync();

        Assert.Equal(HttpStatusCode.BadRequest, (await UploadAsync(a, "<script>alert(1)</script>"u8.ToArray(), "image/png")).StatusCode);
        var big = new byte[1024 * 1024 + 1];
        Png.CopyTo(big, 0);
        Assert.Equal(HttpStatusCode.BadRequest, (await UploadAsync(a, big, "image/png")).StatusCode);
    }

    [Fact]
    public async Task Lists_and_unblocks_blocked_users()
    {
        var (a, b) = (await api.NewUserAsync(), await api.NewUserAsync());
        (await a.Client.PostAsync($"/api/users/{b.UserName}/block", null)).EnsureSuccessStatusCode();

        var blocked = (await a.Client.GetFromJsonAsync<List<BlockedUserDto>>("/api/me/blocks", CinelogApiFactory.Json))!;
        Assert.Equal(b.UserName, Assert.Single(blocked).User.UserName);

        (await a.Client.DeleteAsync($"/api/users/{b.UserName}/block")).EnsureSuccessStatusCode();
        Assert.Empty((await a.Client.GetFromJsonAsync<List<BlockedUserDto>>("/api/me/blocks", CinelogApiFactory.Json))!);
    }

    [Fact]
    public async Task Feed_shows_followed_users_activity_newest_first()
    {
        var (me, friend, stranger) = (await api.NewUserAsync(), await api.NewUserAsync(), await api.NewUserAsync());
        await me.FollowAsync(friend);
        var (x, y) = (await api.NewTitleAsync(), await api.NewTitleAsync());
        await friend.RateAsync(x.Id, 4);
        await friend.RateAsync(y.Id, 5, "Möhtəşəm", spoilers: true);
        await stranger.RateAsync(x.Id, 1, "Görmə");

        var feed = (await me.Client.GetFromJsonAsync<PagedResult<FeedItemDto>>("/api/feed", CinelogApiFactory.Json))!;

        Assert.Equal([y.Id, x.Id], feed.Items.Select(i => i.Title.Id));
        Assert.All(feed.Items, i => Assert.Equal(friend.UserName, i.User.UserName));
        Assert.True(feed.Items[0].ContainsSpoilers);
        Assert.Equal("Möhtəşəm", feed.Items[0].Review);
    }

    [Fact]
    public async Task Feed_requires_login()
    {
        Assert.Equal(HttpStatusCode.Unauthorized, (await api.CreateClient().GetAsync("/api/feed")).StatusCode);
    }
}
