using System.Net;

namespace Cinelog.IntegrationTests;

[Collection(ApiCollection.Name)]
public sealed class AuthSmokeTests(CinelogApiFactory api)
{
    [Fact]
    public async Task Register_then_me_returns_user()
    {
        var client = await api.CreateAuthenticatedClientAsync(CinelogApiFactory.NewUserName());

        var response = await client.GetAsync("/api/auth/me");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }
}
