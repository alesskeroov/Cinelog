using System.Net;
using System.Net.Http.Json;
using Cinelog.Application.Abstractions;
using Cinelog.Application.Common;
using Cinelog.Application.Features.Titles;
using Cinelog.Domain.Enums;

namespace Cinelog.IntegrationTests;

[Collection(ApiCollection.Name)]
public sealed class DiscoverTests(CinelogApiFactory api)
{
    private readonly HttpClient _client = api.CreateClient();

    [Fact]
    public async Task Discover_passes_filters_to_tmdb_and_maps_rating()
    {
        // Unikal janr: paylaşılan saxta klientdə öz sorğumuzu tapmaq üçün
        var genre = Random.Shared.Next(100_000, 999_999);

        var page = await _client.GetFromJsonAsync<PagedResult<TitleSummaryDto>>(
            $"/api/titles/discover?type=tv&genre={genre}&decade=1990&minRating=7&sort=rating&page=1", CinelogApiFactory.Json);

        var query = Assert.Single(api.Tmdb.DiscoverQueries, q => q.GenreId == genre);
        Assert.Equal((MediaType.TvShow, (int?)1990, (int?)null, (decimal?)7, TmdbDiscoverSort.Rating, 1),
            (query.MediaType, query.Decade, query.Year, query.MinRating, query.Sort, query.Page));
        Assert.Equal(3, page!.Items.Count);
        Assert.All(page.Items, i => Assert.Equal(7.5m, i.TmdbRating));
        Assert.True(page.HasMore);   // 1 < 2 səhifə
    }

    [Fact]
    public async Task Discover_last_page_has_no_more()
    {
        var page = await _client.GetFromJsonAsync<PagedResult<TitleSummaryDto>>(
            $"/api/titles/discover?genre={Random.Shared.Next(100_000, 999_999)}&page=2", CinelogApiFactory.Json);

        Assert.False(page!.HasMore);
    }

    [Theory]
    [InlineData("sort=best")]
    [InlineData("year=2020&decade=2010")]
    [InlineData("decade=1995")]
    [InlineData("page=0")]
    [InlineData("page=501")]
    [InlineData("minRating=11")]
    [InlineData("genre=-1")]
    public async Task Discover_validates_filters(string query)
    {
        var response = await _client.GetAsync($"/api/titles/discover?{query}");

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Now_playing_returns_movies()
    {
        var items = await _client.GetFromJsonAsync<List<TitleSummaryDto>>("/api/titles/now-playing", CinelogApiFactory.Json);

        Assert.NotEmpty(items!);
        Assert.All(items!, i => Assert.Equal(MediaType.Movie, i.MediaType));
    }
}
