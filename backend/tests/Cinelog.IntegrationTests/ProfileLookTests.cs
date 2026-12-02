using System.Net;
using System.Net.Http.Json;
using Cinelog.Application.Common;
using Cinelog.Application.Features.Matching;
using Cinelog.Application.Features.Titles;
using Cinelog.Application.Features.Users;
using Cinelog.Domain.Enums;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace Cinelog.IntegrationTests;

[Collection(ApiCollection.Name)]
public sealed class ProfileLookTests(CinelogApiFactory api)
{
    private async Task<TitleDto> ImportAsync(params int[] genres)
    {
        var movie = api.Tmdb.AddMovie($"Look{Guid.NewGuid():N}"[..16], genres: genres);
        return (await api.CreateClient().GetFromJsonAsync<TitleDto>($"/api/titles/tmdb/movie/{movie.TmdbId}", CinelogApiFactory.Json))!;
    }

    private static async Task<ProfileDto> ProfileAsync(TestUser u) =>
        (await u.Client.GetFromJsonAsync<ProfileDto>($"/api/users/{u.UserName}", CinelogApiFactory.Json))!;

    [Fact]
    public async Task Appearance_sets_banner_from_logged_title_and_accent()
    {
        var u = await api.NewUserAsync();
        var title = await ImportAsync();
        await u.RateAsync(title.Id, 4);

        var response = await u.Client.PutAsJsonAsync("/api/me/appearance", new { bannerTitleId = title.Id, accentColor = "Violet" });

        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
        var look = (await ProfileAsync(u)).Look!;
        Assert.Equal(("/b.jpg", (Guid?)title.Id, "violet"), (look.BannerPath, look.BannerTitleId, look.AccentColor));
    }

    [Fact]
    public async Task Appearance_can_be_cleared()
    {
        var u = await api.NewUserAsync();
        var title = await ImportAsync();
        await u.RateAsync(title.Id, 4);
        await u.Client.PutAsJsonAsync("/api/me/appearance", new { bannerTitleId = title.Id, accentColor = "rose" });

        await u.Client.PutAsJsonAsync("/api/me/appearance", new { bannerTitleId = (Guid?)null, accentColor = (string?)null });

        var look = (await ProfileAsync(u)).Look!;
        Assert.Equal((null, null, null), (look.BannerPath, look.BannerTitleId, look.AccentColor));
    }

    [Fact]
    public async Task Banner_must_be_a_title_the_user_logged()
    {
        var u = await api.NewUserAsync();
        var foreign = await ImportAsync();

        var response = await u.Client.PutAsJsonAsync("/api/me/appearance", new { bannerTitleId = foreign.Id });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Unknown_accent_color_is_rejected()
    {
        var u = await api.NewUserAsync();

        var response = await u.Client.PutAsJsonAsync("/api/me/appearance", new { accentColor = "neon" });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Top_genres_count_only_liked_titles()
    {
        var u = await api.NewUserAsync();
        await u.RateAsync((await ImportAsync(878, 18)).Id, 5);
        await u.RateAsync((await ImportAsync(878)).Id, 4);
        await u.RateAsync((await ImportAsync(878, 53)).Id, 3.5m);
        await u.RateAsync((await ImportAsync(18)).Id, 4);        // 878: 3, 18: 2, 53: 1
        await u.RateAsync((await ImportAsync(27, 27)).Id, 1);   // bəyənilməyib: sayılmır

        var look = (await ProfileAsync(u)).Look!;

        Assert.Equal([878, 18], look.TopGenreIds);
    }

    [Fact]
    public async Task Match_cards_carry_look_and_favorites()
    {
        var (a, b) = await api.MatchedPairAsync();
        var title = await ImportAsync(35);
        await b.RateAsync(title.Id, 5);
        (await b.Client.PutAsJsonAsync("/api/me/appearance", new { bannerTitleId = title.Id, accentColor = "amber" })).EnsureSuccessStatusCode();
        (await b.Client.PutAsJsonAsync("/api/me/favorites", new { titleIds = new[] { title.Id } })).EnsureSuccessStatusCode();

        var page = (await a.Client.GetFromJsonAsync<PagedResult<MatchDto>>("/api/matches", CinelogApiFactory.Json))!;

        var card = Assert.Single(page.Items, m => m.User.UserName == b.UserName);
        Assert.Equal(("amber", "/b.jpg"), (card.Look!.AccentColor, card.Look.BannerPath));
        Assert.Contains(35, card.Look.TopGenreIds);
        Assert.Equal(title.Id, Assert.Single(card.Favorites!).Id);
    }

    [Fact]
    public async Task Backfill_fills_genres_of_old_titles()
    {
        var title = await ImportAsync();   // janrsız yazılıb
        api.Tmdb.Add(api.Tmdb.AddMovie(title.Name, title.TmdbId, genres: [16, 10751]));

        await using (var scope = api.Services.CreateAsyncScope())
        {
            var service = scope.ServiceProvider.GetRequiredService<TitleService>();
            Guid? cursor = null;
            do cursor = await service.BackfillGenresAsync(cursor, 50, CancellationToken.None);
            while (cursor is not null);
        }

        int[] genres = [];
        await api.WithDbAsync(async db => genres = (await db.Titles.SingleAsync(t => t.Id == title.Id)).GenreIds);
        Assert.Equal(new[] { 16, 10751 }, genres);
    }
}
