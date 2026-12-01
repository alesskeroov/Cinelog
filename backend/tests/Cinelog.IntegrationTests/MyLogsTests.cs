using System.Net;
using System.Net.Http.Json;
using Cinelog.Application.Features.Logs;
using Cinelog.Application.Features.Titles;
using Cinelog.Domain.Enums;

namespace Cinelog.IntegrationTests;

[Collection(ApiCollection.Name)]
public sealed class MyLogsTests(CinelogApiFactory api)
{
    private async Task<TitleDto> ImportTitleAsync()
    {
        var movie = api.Tmdb.AddMovie($"Mine{Guid.NewGuid():N}"[..16]);
        return (await api.CreateClient().GetFromJsonAsync<TitleDto>($"/api/titles/tmdb/movie/{movie.TmdbId}", CinelogApiFactory.Json))!;
    }

    private static async Task<LogDto> CreateLogAsync(HttpClient client, Guid titleId, decimal rating)
    {
        var response = await client.PostAsJsonAsync("/api/logs", new { titleId, rating });
        response.EnsureSuccessStatusCode();
        return (await response.Content.ReadFromJsonAsync<LogDto>(CinelogApiFactory.Json))!;
    }

    private static async Task<List<MyLogDto>> GetMineAsync(HttpClient client, string query = "") =>
        (await client.GetFromJsonAsync<List<MyLogDto>>($"/api/logs/me{query}", CinelogApiFactory.Json))!;

    [Fact]
    public async Task Returns_only_my_logs_newest_first()
    {
        var me = await api.CreateAuthenticatedClientAsync(CinelogApiFactory.NewUserName());
        var other = await api.CreateAuthenticatedClientAsync(CinelogApiFactory.NewUserName());
        var title = await ImportTitleAsync();
        var first = await CreateLogAsync(me, title.Id, 3m);
        var second = await CreateLogAsync(me, title.Id, 4m);
        await CreateLogAsync(other, title.Id, 5m);

        var mine = await GetMineAsync(me);

        Assert.Equal([second.Id, first.Id], mine.Select(l => l.Id));
    }

    [Fact]
    public async Task Filters_by_title()
    {
        var me = await api.CreateAuthenticatedClientAsync(CinelogApiFactory.NewUserName());
        var x = await ImportTitleAsync();
        var y = await ImportTitleAsync();
        await CreateLogAsync(me, x.Id, 3m);
        await CreateLogAsync(me, y.Id, 4m);

        var mine = await GetMineAsync(me, $"?titleId={x.Id}");

        Assert.Equal(x.Id, Assert.Single(mine).TitleId);
    }

    [Fact]
    public async Task Includes_tmdb_id_and_media_type()
    {
        var me = await api.CreateAuthenticatedClientAsync(CinelogApiFactory.NewUserName());
        var title = await ImportTitleAsync();
        await CreateLogAsync(me, title.Id, 4.5m);

        var log = Assert.Single(await GetMineAsync(me));

        Assert.Equal(title.TmdbId, log.TmdbId);
        Assert.Equal(MediaType.Movie, log.MediaType);
        Assert.Equal(4.5m, log.Rating);
    }

    [Fact]
    public async Task Unauthenticated_returns_401()
    {
        var response = await api.CreateClient().GetAsync("/api/logs/me");

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }
}
