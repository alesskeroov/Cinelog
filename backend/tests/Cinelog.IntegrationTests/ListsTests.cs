using System.Net;
using System.Net.Http.Json;
using Cinelog.Application.Features.Lists;
using Microsoft.EntityFrameworkCore;

namespace Cinelog.IntegrationTests;

[Collection(ApiCollection.Name)]
public sealed class ListsTests(CinelogApiFactory api)
{
    private static object Body(string name, IEnumerable<Guid> titles, bool isPublic = true, int? version = null, string? description = null) => new
    {
        name, description, isPublic, version = version ?? 0,
        items = titles.Select(id => new { titleId = id, note = (string?)null }).ToList(),
    };

    private static async Task<ListDetailsDto> CreateAsync(TestUser user, string name, IEnumerable<Guid> titles, bool isPublic = true)
    {
        var response = await user.Client.PostAsJsonAsync("/api/lists", Body(name, titles, isPublic));
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        return (await response.Content.ReadFromJsonAsync<ListDetailsDto>(CinelogApiFactory.Json))!;
    }

    private static Task<HttpResponseMessage> GetAsync(HttpClient client, Guid id) => client.GetAsync($"/api/lists/{id}");

    private static async Task<ListDetailsDto> ReadAsync(HttpClient client, Guid id) =>
        (await client.GetFromJsonAsync<ListDetailsDto>($"/api/lists/{id}", CinelogApiFactory.Json))!;

    [Fact]
    public async Task Create_returns_list_with_items_in_order()
    {
        var a = await api.NewUserAsync();
        var t = await api.NewTitlesAsync(3);

        var list = await CreateAsync(a, "Top", [t[2], t[0], t[1]]);

        Assert.Equal("Top", list.Name);
        Assert.True(list.IsMine);
        Assert.Equal(1, list.Version);
        Assert.Equal(a.UserName, list.Owner.UserName);
        Assert.Equal([t[2], t[0], t[1]], list.Items.Select(i => i.Title.Id));
        Assert.Equal([1, 2, 3], list.Items.Select(i => i.Position));
    }

    [Fact]
    public async Task Update_replaces_meta_items_order_and_notes()
    {
        var a = await api.NewUserAsync();
        var t = await api.NewTitlesAsync(3);
        var list = await CreateAsync(a, "Top", [t[0], t[1]]);

        var response = await a.Client.PutAsJsonAsync($"/api/lists/{list.Id}", new
        {
            name = "Yeni ad", description = "Haqqında", isPublic = false, version = list.Version,
            items = new[] { new { titleId = t[2], note = (string?)"Əla" }, new { titleId = t[0], note = (string?)null } },
        });
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var read = await ReadAsync(a.Client, list.Id);
        Assert.Equal(("Yeni ad", "Haqqında", false), (read.Name, read.Description, read.IsPublic));
        Assert.Equal([t[2], t[0]], read.Items.Select(i => i.Title.Id));
        Assert.Equal("Əla", read.Items[0].Note);
        Assert.True(read.Version > list.Version);
    }

    [Fact]
    public async Task Stale_version_returns_409_and_keeps_items()
    {
        var a = await api.NewUserAsync();
        var t = await api.NewTitlesAsync(3);
        var list = await CreateAsync(a, "Top", [t[0]]);

        var first = await a.Client.PutAsJsonAsync($"/api/lists/{list.Id}", Body("Top", [t[0], t[1]], version: list.Version));
        var second = await a.Client.PutAsJsonAsync($"/api/lists/{list.Id}", Body("Top", [t[2]], version: list.Version));

        Assert.Equal(HttpStatusCode.OK, first.StatusCode);
        Assert.Equal(HttpStatusCode.Conflict, second.StatusCode);
        Assert.Equal([t[0], t[1]], (await ReadAsync(a.Client, list.Id)).Items.Select(i => i.Title.Id));
    }

    [Fact]
    public async Task Private_list_is_404_for_others_and_guests()
    {
        var (a, b) = (await api.NewUserAsync(), await api.NewUserAsync());
        var list = await CreateAsync(a, "Gizli", [], isPublic: false);

        Assert.Equal(HttpStatusCode.NotFound, (await GetAsync(b.Client, list.Id)).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await GetAsync(api.CreateClient(), list.Id)).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await GetAsync(a.Client, list.Id)).StatusCode);
    }

    [Fact]
    public async Task Public_list_is_visible_to_guests()
    {
        var a = await api.NewUserAsync();
        var list = await CreateAsync(a, "Açıq", await api.NewTitlesAsync(1));

        var read = await ReadAsync(api.CreateClient(), list.Id);

        Assert.False(read.IsMine);
        Assert.Single(read.Items);
    }

    [Fact]
    public async Task Others_cannot_update_or_delete()
    {
        var (a, b) = (await api.NewUserAsync(), await api.NewUserAsync());
        var list = await CreateAsync(a, "Top", []);

        Assert.Equal(HttpStatusCode.NotFound, (await b.Client.PutAsJsonAsync($"/api/lists/{list.Id}", Body("Oğurluq", [], version: list.Version))).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await b.Client.DeleteAsync($"/api/lists/{list.Id}")).StatusCode);
        Assert.Equal("Top", (await ReadAsync(a.Client, list.Id)).Name);
    }

    [Fact]
    public async Task Blocked_user_gets_404_on_public_list()
    {
        var (a, b) = (await api.NewUserAsync(), await api.NewUserAsync());
        var listA = await CreateAsync(a, "A", []);
        var listB = await CreateAsync(b, "B", []);

        (await b.Client.PostAsync($"/api/users/{a.UserName}/block", null)).EnsureSuccessStatusCode();

        Assert.Equal(HttpStatusCode.NotFound, (await GetAsync(b.Client, listA.Id)).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await GetAsync(a.Client, listB.Id)).StatusCode);
    }

    [Fact]
    public async Task Unknown_title_returns_404()
    {
        var a = await api.NewUserAsync();

        var response = await a.Client.PostAsJsonAsync("/api/lists", Body("Top", [Guid.NewGuid()]));

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
        var count = 0;
        await api.WithDbAsync(async db => count = await db.UserLists.CountAsync(l => l.Owner.UserName == a.UserName));
        Assert.Equal(0, count);
    }

    [Fact]
    public async Task Invalid_input_returns_400()
    {
        var a = await api.NewUserAsync();
        var t = await api.NewTitleAsync();

        async Task<HttpStatusCode> Post(object body) => (await a.Client.PostAsJsonAsync("/api/lists", body)).StatusCode;

        Assert.Equal(HttpStatusCode.BadRequest, await Post(Body(new string('a', 101), [])));
        Assert.Equal(HttpStatusCode.BadRequest, await Post(Body("", [])));
        Assert.Equal(HttpStatusCode.BadRequest, await Post(Body("Top", [t.Id, t.Id])));
        Assert.Equal(HttpStatusCode.BadRequest, await Post(new { name = "Top", isPublic = true, items = new[] { new { titleId = t.Id, note = new string('a', 501) } } }));
        Assert.Equal(HttpStatusCode.BadRequest, await Post(Body("Top", Enumerable.Range(0, 251).Select(_ => t.Id))));
    }

    [Fact]
    public async Task Delete_removes_list_and_items()
    {
        var a = await api.NewUserAsync();
        var t = await api.NewTitleAsync();
        var list = await CreateAsync(a, "Top", [t.Id]);

        Assert.Equal(HttpStatusCode.NoContent, (await a.Client.DeleteAsync($"/api/lists/{list.Id}")).StatusCode);

        Assert.Equal(HttpStatusCode.NotFound, (await GetAsync(a.Client, list.Id)).StatusCode);
        var (items, titleExists) = (0, false);
        await api.WithDbAsync(async db =>
        {
            items = await db.UserListItems.CountAsync(i => i.ListId == list.Id);
            titleExists = await db.Titles.AnyAsync(x => x.Id == t.Id);
        });
        Assert.Equal((0, true), (items, titleExists));
    }
}
