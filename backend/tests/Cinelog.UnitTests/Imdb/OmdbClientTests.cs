using System.Net;
using Cinelog.Application.Abstractions;
using Cinelog.Infrastructure.Imdb;
using Cinelog.UnitTests.Tmdb;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;

namespace Cinelog.UnitTests.Imdb;

public sealed class OmdbClientTests
{
    private static OmdbClient CreateClient(StubHttpMessageHandler handler, string? key = "k") =>
        new(new HttpClient(handler), Options.Create(new OmdbOptions { ApiKey = key }), NullLogger<OmdbClient>.Instance);

    [Fact]
    public async Task Parses_rating_and_votes_with_thousand_separators()
    {
        var handler = StubHttpMessageHandler.Json("""{ "Response": "True", "imdbRating": "8.5", "imdbVotes": "640,123" }""");

        var rating = await CreateClient(handler).GetRatingAsync("tt15239678", CancellationToken.None);

        Assert.Equal(new ImdbRating(8.5m, 640_123), rating);
        Assert.Contains("i=tt15239678", handler.Requests.Single().RequestUri!.Query);
    }

    [Theory]
    [InlineData("""{ "Response": "True", "imdbRating": "N/A", "imdbVotes": "N/A" }""")]
    [InlineData("""{ "Response": "False", "Error": "Incorrect IMDb ID." }""")]
    [InlineData("not json")]
    public async Task Returns_null_when_rating_is_missing_or_invalid(string body)
    {
        var rating = await CreateClient(StubHttpMessageHandler.Json(body)).GetRatingAsync("tt1", CancellationToken.None);

        Assert.Null(rating);
    }

    [Fact]
    public async Task Returns_null_on_server_error()
    {
        var handler = StubHttpMessageHandler.Json("{}", HttpStatusCode.Unauthorized);

        Assert.Null(await CreateClient(handler).GetRatingAsync("tt1", CancellationToken.None));
    }

    [Fact]
    public async Task Does_not_call_omdb_without_api_key()
    {
        var handler = StubHttpMessageHandler.Json("{}");

        Assert.Null(await CreateClient(handler, key: null).GetRatingAsync("tt1", CancellationToken.None));
        Assert.Empty(handler.Requests);
    }
}
