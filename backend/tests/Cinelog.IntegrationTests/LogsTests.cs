using System.Net;
using System.Net.Http.Json;
using Cinelog.Application.Features.Logs;
using Cinelog.Application.Features.Titles;

namespace Cinelog.IntegrationTests;

[Collection(ApiCollection.Name)]
public sealed class LogsTests(CinelogApiFactory api)
{
    /// <summary>Saxta TMDB-yə film əlavə edir, onu bazaya gətirir və daxili Id-sini qaytarır.</summary>
    private async Task<Guid> ImportTitleAsync()
    {
        var movie = api.Tmdb.AddMovie($"Log{Guid.NewGuid():N}"[..16]);
        var title = await api.CreateClient().GetFromJsonAsync<TitleDto>($"/api/titles/tmdb/movie/{movie.TmdbId}", CinelogApiFactory.Json);
        return title!.Id;
    }

    private static Task<HttpResponseMessage> CreateLogAsync(HttpClient client, object body) =>
        client.PostAsJsonAsync("/api/logs", body);

    [Fact]
    public async Task Create_without_date_returns_201()
    {
        var client = await api.CreateAuthenticatedClientAsync(CinelogApiFactory.NewUserName());
        var titleId = await ImportTitleAsync();

        var response = await CreateLogAsync(client, new { titleId, rating = 4.5m });

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var log = await response.Content.ReadFromJsonAsync<LogDto>(CinelogApiFactory.Json);
        Assert.Null(log!.WatchedOn);
        Assert.Equal(4.5m, log.Rating);
        Assert.Equal(titleId, log.TitleId);
    }

    [Fact]
    public async Task Create_for_unknown_title_returns_404()
    {
        var client = await api.CreateAuthenticatedClientAsync(CinelogApiFactory.NewUserName());

        var response = await CreateLogAsync(client, new { titleId = Guid.NewGuid(), rating = 4m });

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task Create_with_invalid_rating_returns_400()
    {
        var client = await api.CreateAuthenticatedClientAsync(CinelogApiFactory.NewUserName());
        var titleId = await ImportTitleAsync();

        var response = await CreateLogAsync(client, new { titleId, rating = 0.3m });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Create_with_future_date_returns_400()
    {
        var client = await api.CreateAuthenticatedClientAsync(CinelogApiFactory.NewUserName());
        var titleId = await ImportTitleAsync();
        var future = DateOnly.FromDateTime(DateTime.UtcNow.AddDays(10));

        var response = await CreateLogAsync(client, new { titleId, watchedOn = future, rating = 4m });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Unauthenticated_returns_401()
    {
        var response = await CreateLogAsync(api.CreateClient(), new { titleId = Guid.NewGuid(), rating = 4m });

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task Owner_can_update_log()
    {
        var client = await api.CreateAuthenticatedClientAsync(CinelogApiFactory.NewUserName());
        var created = await (await CreateLogAsync(client, new { titleId = await ImportTitleAsync(), rating = 3m }))
            .Content.ReadFromJsonAsync<LogDto>(CinelogApiFactory.Json);

        var response = await client.PutAsJsonAsync($"/api/logs/{created!.Id}", new { rating = 5m, review = "Əla!" });

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var updated = await response.Content.ReadFromJsonAsync<LogDto>(CinelogApiFactory.Json);
        Assert.Equal(5m, updated!.Rating);
        Assert.Equal("Əla!", updated.Review);
    }

    [Fact]
    public async Task Update_other_users_log_returns_404()
    {
        var owner = await api.CreateAuthenticatedClientAsync(CinelogApiFactory.NewUserName());
        var stranger = await api.CreateAuthenticatedClientAsync(CinelogApiFactory.NewUserName());
        var created = await (await CreateLogAsync(owner, new { titleId = await ImportTitleAsync(), rating = 3m }))
            .Content.ReadFromJsonAsync<LogDto>(CinelogApiFactory.Json);

        var update = await stranger.PutAsJsonAsync($"/api/logs/{created!.Id}", new { rating = 1m });
        var delete = await stranger.DeleteAsync($"/api/logs/{created.Id}");

        Assert.Equal(HttpStatusCode.NotFound, update.StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, delete.StatusCode);
    }

    [Fact]
    public async Task Delete_then_update_returns_404()
    {
        var client = await api.CreateAuthenticatedClientAsync(CinelogApiFactory.NewUserName());
        var created = await (await CreateLogAsync(client, new { titleId = await ImportTitleAsync(), rating = 3m }))
            .Content.ReadFromJsonAsync<LogDto>(CinelogApiFactory.Json);

        var delete = await client.DeleteAsync($"/api/logs/{created!.Id}");
        var update = await client.PutAsJsonAsync($"/api/logs/{created.Id}", new { rating = 4m });

        Assert.Equal(HttpStatusCode.NoContent, delete.StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, update.StatusCode);
    }
}
