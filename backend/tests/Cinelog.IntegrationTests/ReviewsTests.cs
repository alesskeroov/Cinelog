using System.Net.Http.Json;
using Cinelog.Application.Common;
using Cinelog.Application.Features.Titles;

namespace Cinelog.IntegrationTests;

[Collection(ApiCollection.Name)]
public sealed class ReviewsTests(CinelogApiFactory api)
{
    private async Task<List<ReviewDto>> ReviewsAsync(Guid titleId) =>
        (await api.CreateClient().GetFromJsonAsync<PagedResult<ReviewDto>>($"/api/titles/{titleId}/reviews", CinelogApiFactory.Json))!
        .Items.ToList();

    [Fact]
    public async Task Lists_only_logs_with_text_newest_first()
    {
        var (a, b, c) = (await api.NewUserAsync(), await api.NewUserAsync(), await api.NewUserAsync());
        var title = await api.NewTitleAsync();
        await a.RateAsync(title.Id, 4, "Əla film");
        await b.RateAsync(title.Id, 5);                    // rəysiz — siyahıda olmamalıdır
        await c.RateAsync(title.Id, 2, "Darıxdırıcı", spoilers: true);

        var reviews = await ReviewsAsync(title.Id);

        Assert.Equal([c.UserName, a.UserName], reviews.Select(r => r.User.UserName));
        Assert.True(reviews[0].ContainsSpoilers);
        Assert.Equal((2m, "Darıxdırıcı"), (reviews[0].Rating!.Value, reviews[0].Review));
        Assert.False(reviews[1].ContainsSpoilers);
    }

    [Fact]
    public async Task Unknown_title_returns_empty_list()
    {
        Assert.Empty(await ReviewsAsync(Guid.NewGuid()));
    }
}
