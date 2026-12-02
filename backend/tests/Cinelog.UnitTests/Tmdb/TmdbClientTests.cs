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

    [Fact]
    public async Task Extras_for_movie_map_director_cast_and_codes()
    {
        var handler = StubHttpMessageHandler.Json("""
            { "id": 693134, "imdb_id": "tt15239678", "runtime": 166, "original_language": "en",
              "genres": [ { "id": 878, "name": "Science Fiction" } ],
              "production_countries": [ { "iso_3166_1": "US", "name": "United States of America" } ],
              "spoken_languages": [ { "iso_639_1": "en" }, { "iso_639_1": "xx" } ],
              "credits": {
                "cast": [
                  { "id": 2, "name": "Zendaya", "character": "Chani", "order": 1 },
                  { "id": 1, "name": "Timothée Chalamet", "character": "Paul", "order": 0, "profile_path": "/t.jpg" } ],
                "crew": [
                  { "id": 9, "name": "Hans Zimmer", "job": "Original Music Composer" },
                  { "id": 7, "name": "Denis Villeneuve", "job": "Director" },
                  { "id": 7, "name": "Denis Villeneuve", "job": "Screenplay" },
                  { "id": 8, "name": "Someone", "job": "Catering" } ] } }
            """);

        var extras = (await CreateClient(handler).GetExtrasAsync(693134, MediaType.Movie, CancellationToken.None))!;

        Assert.Contains("append_to_response=credits,external_ids", handler.Requests.Single().RequestUri!.Query);
        Assert.Equal("tt15239678", extras.ImdbId);
        Assert.Equal(166, extras.RuntimeMinutes);
        Assert.Equal(["US"], extras.CountryCodes);
        Assert.Equal(["en"], extras.LanguageCodes);                                  // "xx" atılır, təkrar yoxdur
        Assert.Equal("Denis Villeneuve", Assert.Single(extras.Directors).Name);
        Assert.Equal(["Timothée Chalamet", "Zendaya"], extras.Cast.Select(c => c.Name));   // order-ə görə
        Assert.Equal(["Director", "Screenplay", "Original Music Composer"], extras.Crew.Select(c => c.Role));
    }

    [Fact]
    public async Task Extras_for_tv_use_creators_episode_runtime_and_external_ids()
    {
        var handler = StubHttpMessageHandler.Json("""
            { "id": 1, "episode_run_time": [0, 24], "original_language": "ja",
              "created_by": [ { "id": 5, "name": "Creator One" } ],
              "external_ids": { "imdb_id": "tt0988824" } }
            """);

        var extras = (await CreateClient(handler).GetExtrasAsync(1, MediaType.TvShow, CancellationToken.None))!;

        Assert.Equal("tt0988824", extras.ImdbId);
        Assert.Equal(24, extras.RuntimeMinutes);
        Assert.Equal(("Creator One", "Creator"), (extras.Directors.Single().Name, extras.Directors.Single().Role));
        Assert.Empty(extras.Cast);
    }

    [Fact]
    public async Task Extras_return_null_on_404()
    {
        var handler = StubHttpMessageHandler.Json("{}", HttpStatusCode.NotFound);

        Assert.Null(await CreateClient(handler).GetExtrasAsync(1, MediaType.Movie, CancellationToken.None));
    }

    private static TmdbDiscoverQuery Discover(
        MediaType type = MediaType.Movie, int? genre = null, int? year = null, int? decade = null,
        decimal? minRating = null, TmdbDiscoverSort sort = TmdbDiscoverSort.Popular) =>
        new(type, genre, year, decade, minRating, sort, Page: 2, ReleasedBefore: new DateOnly(2026, 12, 2));

    [Fact]
    public async Task Discover_movie_builds_filters_and_caps_date_at_today()
    {
        var handler = StubHttpMessageHandler.Json("""
            { "page": 2, "total_pages": 900, "results": [ { "id": 1, "title": "A", "release_date": "2024-01-01", "vote_average": 7.84 } ] }
            """);

        var page = await CreateClient(handler).DiscoverAsync(
            Discover(genre: 878, decade: 2020, minRating: 7.5m, sort: TmdbDiscoverSort.Rating), CancellationToken.None);

        var query = handler.Requests.Single().RequestUri!.Query;
        Assert.StartsWith("https://api.themoviedb.org/3/discover/movie?", handler.Requests.Single().RequestUri!.AbsoluteUri);
        Assert.Contains("with_genres=878", query);
        Assert.Contains("sort_by=vote_average.desc", query);
        Assert.Contains("vote_average.gte=7.5", query);
        Assert.Contains("primary_release_date.gte=2020-01-01", query);
        Assert.Contains("primary_release_date.lte=2026-12-02", query);   // 2029 yox, bu gün
        Assert.Contains("include_adult=false", query);
        Assert.Equal(500, page.TotalPages);                               // TMDB limiti
        Assert.Equal(7.8m, page.Items.Single().VoteAverage);
    }

    [Fact]
    public async Task Discover_tv_uses_first_air_date_and_year_range()
    {
        var handler = StubHttpMessageHandler.Json("""{ "results": [ { "id": 1, "name": "S", "vote_average": 0 } ] }""");

        var page = await CreateClient(handler).DiscoverAsync(Discover(MediaType.TvShow, year: 2002, sort: TmdbDiscoverSort.Newest), CancellationToken.None);

        var query = handler.Requests.Single().RequestUri!.Query;
        Assert.Contains("sort_by=first_air_date.desc", query);
        Assert.Contains("first_air_date.gte=2002-01-01", query);
        Assert.Contains("first_air_date.lte=2002-12-31", query);
        Assert.Null(page.Items.Single().VoteAverage);   // 0 = səs yoxdur
    }
}
