using System.Net;
using System.Net.Http.Json;
using Cinelog.Application.Features.Titles;
using Cinelog.Domain.Enums;
using Cinelog.IntegrationTests.Fakes;

namespace Cinelog.IntegrationTests;

[Collection(ApiCollection.Name)]
public sealed class TitlesTests(CinelogApiFactory api)
{
    private readonly HttpClient _client = api.CreateClient();

    private static string UniqueName() => $"Film{Guid.NewGuid():N}"[..16];

    [Fact]
    public async Task Search_returns_fake_results()
    {
        var name = UniqueName();
        api.Tmdb.AddMovie(name);

        var results = await _client.GetFromJsonAsync<List<TitleSummaryDto>>($"/api/titles/search?q={name}", CinelogApiFactory.Json);

        var result = Assert.Single(results!);
        Assert.Equal(name, result.Name);
        Assert.Equal(MediaType.Movie, result.MediaType);
    }

    [Fact]
    public async Task Search_is_cached()
    {
        var name = UniqueName();
        api.Tmdb.AddMovie(name);

        await _client.GetAsync($"/api/titles/search?q={name}");
        await _client.GetAsync($"/api/titles/search?q={name.ToUpperInvariant()}");   // böyük hərf də eyni açardır

        Assert.Equal(1, api.Tmdb.SearchQueries.Count(q => q.Equals(name, StringComparison.OrdinalIgnoreCase)));
    }

    [Theory]
    [InlineData("%20%20")]
    [InlineData("a")]
    public async Task Search_validates_query(string q)
    {
        var response = await _client.GetAsync($"/api/titles/search?q={q}");

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Search_rejects_too_long_query()
    {
        var response = await _client.GetAsync($"/api/titles/search?q={new string('x', 101)}");

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Import_twice_returns_same_id()
    {
        var movie = api.Tmdb.AddMovie(UniqueName());

        var first = await _client.GetFromJsonAsync<TitleDto>($"/api/titles/tmdb/movie/{movie.TmdbId}", CinelogApiFactory.Json);
        var second = await _client.GetFromJsonAsync<TitleDto>($"/api/titles/tmdb/movie/{movie.TmdbId}", CinelogApiFactory.Json);

        Assert.Equal(first!.Id, second!.Id);
        Assert.Equal(movie.Name, first.Name);
        Assert.Equal(1, api.Tmdb.DetailsCalls(movie.TmdbId, MediaType.Movie));
    }

    [Fact]
    public async Task Concurrent_import_returns_same_id()
    {
        var movie = api.Tmdb.AddMovie(UniqueName());
        var url = $"/api/titles/tmdb/movie/{movie.TmdbId}";

        var responses = await Task.WhenAll(api.CreateClient().GetAsync(url), api.CreateClient().GetAsync(url));

        Assert.All(responses, r => Assert.Equal(HttpStatusCode.OK, r.StatusCode));
        var ids = await Task.WhenAll(responses.Select(r => r.Content.ReadFromJsonAsync<TitleDto>(CinelogApiFactory.Json)));
        Assert.Equal(ids[0]!.Id, ids[1]!.Id);
    }

    [Fact]
    public async Task Imported_title_can_be_read_by_id()
    {
        var movie = api.Tmdb.AddMovie(UniqueName());
        var imported = await _client.GetFromJsonAsync<TitleDto>($"/api/titles/tmdb/movie/{movie.TmdbId}", CinelogApiFactory.Json);

        var byId = await _client.GetFromJsonAsync<TitleDto>($"/api/titles/{imported!.Id}", CinelogApiFactory.Json);

        Assert.Equal(imported, byId);
    }

    [Fact]
    public async Task Import_unknown_tmdb_id_returns_404()
    {
        var response = await _client.GetAsync($"/api/titles/tmdb/tv/{FakeTmdbClient.NewTmdbId()}");

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task Get_by_unknown_id_returns_404()
    {
        var response = await _client.GetAsync($"/api/titles/{Guid.NewGuid()}");

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task Popular_mixes_movies_and_tv()
    {
        var results = await _client.GetFromJsonAsync<List<TitleSummaryDto>>("/api/titles/popular", CinelogApiFactory.Json);

        Assert.Equal(20, results!.Count);
        Assert.Equal(12, results.Count(r => r.MediaType == MediaType.Movie));
        Assert.Equal(8, results.Count(r => r.MediaType == MediaType.TvShow));
    }

    [Fact]
    public async Task Tmdb_down_returns_503()
    {
        api.Tmdb.ThrowUnavailable = true;
        try
        {
            var response = await _client.GetAsync($"/api/titles/search?q={UniqueName()}");

            Assert.Equal(HttpStatusCode.ServiceUnavailable, response.StatusCode);
        }
        finally
        {
            api.Tmdb.ThrowUnavailable = false;
        }
    }
}
