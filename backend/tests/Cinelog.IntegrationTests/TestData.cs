using System.Net.Http.Json;
using Cinelog.Application.Features.Logs;
using Cinelog.Application.Features.Titles;
using Cinelog.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace Cinelog.IntegrationTests;

/// <summary>Test istifadəçisi: adı + onun adından sorğu göndərən klient.</summary>
public sealed record TestUser(string UserName, HttpClient Client)
{
    public async Task<Guid> RateAsync(Guid titleId, decimal? rating, string? review = null, bool spoilers = false)
    {
        var response = await Client.PostAsJsonAsync("/api/logs",
            new { titleId, rating, review, containsSpoilers = spoilers, isRewatch = false });
        response.EnsureSuccessStatusCode();
        return (await response.Content.ReadFromJsonAsync<LogDto>(CinelogApiFactory.Json))!.Id;
    }
}

public static class TestData
{
    public static async Task<TestUser> NewUserAsync(this CinelogApiFactory api)
    {
        var name = CinelogApiFactory.NewUserName();
        return new TestUser(name, await api.CreateAuthenticatedClientAsync(name));
    }

    /// <summary>Saxta TMDB-yə unikal film əlavə edib bazaya gətirir.</summary>
    public static async Task<TitleDto> NewTitleAsync(this CinelogApiFactory api, string prefix = "T")
    {
        var movie = api.Tmdb.AddMovie($"{prefix}{Guid.NewGuid():N}"[..16]);
        return (await api.CreateClient().GetFromJsonAsync<TitleDto>($"/api/titles/tmdb/movie/{movie.TmdbId}", CinelogApiFactory.Json))!;
    }

    public static async Task<List<Guid>> NewTitlesAsync(this CinelogApiFactory api, int count)
    {
        var ids = new List<Guid>();
        for (var i = 0; i < count; i++) ids.Add((await api.NewTitleAsync()).Id);
        return ids;
    }

    /// <summary>Bazada birbaşa dəyişiklik (məs. istifadəçini gizlətmək) — endpoint-dən asılı olmadan.</summary>
    public static async Task WithDbAsync(this CinelogApiFactory api, Func<AppDbContext, Task> action)
    {
        await using var scope = api.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        await action(db);
        await db.SaveChangesAsync();
    }

    /// <summary>5 ortaq filmi eyni qiymətləndirən iki nəfər (100% uyğunluq).</summary>
    public static async Task<(TestUser A, TestUser B)> MatchedPairAsync(this CinelogApiFactory api)
    {
        var (a, b) = (await api.NewUserAsync(), await api.NewUserAsync());
        foreach (var t in await api.NewTitlesAsync(5)) { await a.RateAsync(t, 4); await b.RateAsync(t, 4); }
        return (a, b);
    }

    public static async Task FollowAsync(this TestUser user, TestUser target) =>
        (await user.Client.PostAsync($"/api/users/{target.UserName}/follow", null)).EnsureSuccessStatusCode();

    public static Task HideAsync(this CinelogApiFactory api, string userName) =>
        api.WithDbAsync(async db => (await db.Users.SingleAsync(u => u.UserName == userName)).SetDiscoverable(false));
}
