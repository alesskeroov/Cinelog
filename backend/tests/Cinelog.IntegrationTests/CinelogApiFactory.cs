using System.Net.Http.Headers;
using System.Net.Http.Json;
using Cinelog.Api.Controllers;
using Cinelog.Infrastructure.Persistence;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Testcontainers.PostgreSql;

namespace Cinelog.IntegrationTests;

/// <summary>
/// Bütün inteqrasiya testləri üçün bir dəfə qalxan API + Docker-də ayrıca PostgreSQL.
/// "Testing" mühiti: appsettings.Development.json və user-secrets oxunmur,
/// yəni testlər lokal bazaya və real açarlara toxunmur.
/// </summary>
public sealed class CinelogApiFactory : WebApplicationFactory<Program>, IAsyncLifetime
{
    private const string Password = "Test12345!";

    private readonly PostgreSqlContainer _postgres = new PostgreSqlBuilder("postgres:17")
        .Build();

    public static string NewUserName() => $"u{Guid.NewGuid():N}"[..20];

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Testing");
        builder.UseSetting("ConnectionStrings:Database", _postgres.GetConnectionString());
        builder.UseSetting("Jwt:SigningKey", "test-signing-key-that-is-at-least-32-characters-long");
        builder.UseSetting("Tmdb:ApiReadToken", "test");
        builder.UseSetting("RateLimiting:AuthPermitLimit", "10000");   // testlər çoxlu qeydiyyat edir
    }

    public async Task<HttpClient> CreateAuthenticatedClientAsync(string userName)
    {
        var client = CreateClient();
        var response = await client.PostAsJsonAsync("/api/auth/register",
            new { userName, email = $"{userName}@test.local", password = Password });
        response.EnsureSuccessStatusCode();

        var auth = await response.Content.ReadFromJsonAsync<AuthResponse>()
            ?? throw new InvalidOperationException("Qeydiyyat cavabı boşdur.");
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", auth.AccessToken);
        return client;
    }

    public async Task InitializeAsync()
    {
        await _postgres.StartAsync();
        await Services.ApplyMigrationsAsync();   // "Testing" mühitində Program.cs bunu özü etmir
    }

    async Task IAsyncLifetime.DisposeAsync()
    {
        await _postgres.DisposeAsync();
        await base.DisposeAsync();
    }
}

[CollectionDefinition(Name)]
public sealed class ApiCollection : ICollectionFixture<CinelogApiFactory>
{
    public const string Name = "api";
}
