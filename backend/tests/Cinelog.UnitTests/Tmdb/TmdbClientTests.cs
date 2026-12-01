using System.Net;
using Cinelog.Application.Abstractions;
using Cinelog.Domain.Enums;
using Cinelog.Infrastructure.Tmdb;
using Microsoft.Extensions.Options;

namespace Cinelog.UnitTests.Tmdb;

public sealed class TmdbClientTests
{
    private static TmdbClient CreateClient(StubHttpMessageHandler handler) =>
        new(new HttpClient(handler), Options.Create(new TmdbOptions
        {
            BaseUrl = "https://api.themoviedb.org/3/",
            ApiReadToken = "secret-token"
        }));

    [Fact]
    public async Task Search_drops_people_and_maps_movie_and_tv()
    {
        var handler = StubHttpMessageHandler.Json("""
            { "results": [
                { "id": 27205, "media_type": "movie", "title": "Inception", "release_date": "2010-07-15", "poster_path": "/i.jpg", "overview": "Dreams" },
                { "id": 46260, "media_type": "tv", "name": "Naruto", "first_air_date": "2002-10-03", "poster_path": "/n.jpg" },
                { "id": 6193, "media_type": "person", "name": "Leonardo DiCaprio" }
            ] }
            """);

        var results = await CreateClient(handler).SearchAsync("x", CancellationToken.None);

        Assert.Collection(results,
            r => Assert.Equal((27205, MediaType.Movie, "Inception", (int?)2010), (r.TmdbId, r.MediaType, r.Name, r.ReleaseYear)),
            r => Assert.Equal((46260, MediaType.TvShow, "Naruto", (int?)2002), (r.TmdbId, r.MediaType, r.Name, r.ReleaseYear)));
    }

    [Fact]
    public async Task Search_sends_include_adult_false_and_encodes_query()
    {
        var handler = StubHttpMessageHandler.Json("""{ "results": [] }""");

        await CreateClient(handler).SearchAsync("Ağ ev", CancellationToken.None);

        var url = handler.Requests.Single().RequestUri!.AbsoluteUri;
        Assert.StartsWith("https://api.themoviedb.org/3/search/multi?", url);
        Assert.Contains("include_adult=false", url);
        Assert.Contains("query=A%C4%9F%20ev", url);
    }

    [Fact]
    public async Task Empty_release_date_maps_to_null_year()
    {
        var handler = StubHttpMessageHandler.Json("""
            { "results": [ { "id": 1, "media_type": "movie", "title": "Untitled", "release_date": "", "poster_path": null } ] }
            """);

        var result = (await CreateClient(handler).SearchAsync("x", CancellationToken.None)).Single();

        Assert.Null(result.ReleaseYear);
        Assert.Null(result.PosterPath);
    }

    [Theory]
    [InlineData("ja", true)]
    [InlineData("en", false)]
    public async Task Details_detects_anime(string originalLanguage, bool expectedIsAnime)
    {
        var handler = StubHttpMessageHandler.Json($$"""
            { "id": 46260, "name": "Naruto", "original_name": "ナルト", "first_air_date": "2002-10-03",
              "original_language": "{{originalLanguage}}", "genres": [ { "id": 16, "name": "Animation" } ] }
            """);

        var details = await CreateClient(handler).GetDetailsAsync(46260, MediaType.TvShow, CancellationToken.None);

        Assert.NotNull(details);
        Assert.Equal(expectedIsAnime, details.IsAnime);
        Assert.Equal("https://api.themoviedb.org/3/tv/46260", handler.Requests.Single().RequestUri!.GetLeftPart(UriPartial.Path));
    }

    [Fact]
    public async Task Details_returns_null_on_404()
    {
        var handler = StubHttpMessageHandler.Json("""{ "success": false }""", HttpStatusCode.NotFound);

        Assert.Null(await CreateClient(handler).GetDetailsAsync(999, MediaType.Movie, CancellationToken.None));
    }

    [Fact]
    public async Task Server_error_throws_TmdbUnavailable()
    {
        var handler = StubHttpMessageHandler.Json("{}", HttpStatusCode.ServiceUnavailable);

        await Assert.ThrowsAsync<TmdbUnavailableException>(() => CreateClient(handler).SearchAsync("x", CancellationToken.None));
    }

    [Fact]
    public async Task Network_failure_throws_TmdbUnavailable()
    {
        var handler = new StubHttpMessageHandler(_ => throw new HttpRequestException("DNS"));

        await Assert.ThrowsAsync<TmdbUnavailableException>(() => CreateClient(handler).SearchAsync("x", CancellationToken.None));
    }

    [Fact]
    public async Task Authorization_header_uses_bearer_token()
    {
        var handler = StubHttpMessageHandler.Json("""{ "results": [] }""");

        await CreateClient(handler).GetPopularAsync(MediaType.Movie, CancellationToken.None);

        var request = handler.Requests.Single();
        Assert.Equal("Bearer", request.Headers.Authorization?.Scheme);
        Assert.Equal("secret-token", request.Headers.Authorization?.Parameter);
        Assert.Equal("https://api.themoviedb.org/3/movie/popular", request.RequestUri!.GetLeftPart(UriPartial.Path));
    }
}
