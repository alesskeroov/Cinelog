using System.Net;
using Microsoft.AspNetCore.Hosting;

namespace Cinelog.IntegrationTests;

[Collection(ApiCollection.Name)]
public sealed class TitlesRateLimitTests(CinelogApiFactory api)
{
    [Fact]
    public async Task Titles_endpoints_are_rate_limited_per_client()
    {
        // Ayrıca host: limit 3, ortaq factory-nin limitinə toxunmur (baza eynidir)
        using var limited = api.WithWebHostBuilder(b => b.UseSetting("RateLimiting:TitlesPermitLimit", "3"));
        var client = limited.CreateClient();

        var statuses = new List<HttpStatusCode>();
        for (var i = 0; i < 4; i++)
            statuses.Add((await client.GetAsync("/api/titles/popular")).StatusCode);

        Assert.Equal([HttpStatusCode.OK, HttpStatusCode.OK, HttpStatusCode.OK, HttpStatusCode.TooManyRequests], statuses);
    }
}
