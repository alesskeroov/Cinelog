using System.Threading.RateLimiting;

namespace Cinelog.Api;

public static class RateLimitPolicies
{
    /// <summary>Giriş/qeydiyyat: bir IP-dən dəqiqədə 10 sorğu. Parol təxmin etmə (brute force) hücumuna qarşı.</summary>
    public const string Auth = "auth";

    public static IServiceCollection AddCinelogRateLimiting(this IServiceCollection services, IConfiguration configuration)
    {
        // Testlərdə limit böyüdülür (bir testdə onlarla qeydiyyat olur). Standart: 10.
        var authPermitLimit = configuration.GetValue("RateLimiting:AuthPermitLimit", 10);

        services.AddRateLimiter(options =>
        {
            options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
            options.AddPolicy(Auth, context => RateLimitPartition.GetFixedWindowLimiter(
                partitionKey: context.Connection.RemoteIpAddress?.ToString() ?? "unknown",
                factory: _ => new FixedWindowRateLimiterOptions
                {
                    PermitLimit = authPermitLimit,
                    Window = TimeSpan.FromMinutes(1),
                    QueueLimit = 0
                }));
        });
        return services;
    }
}
