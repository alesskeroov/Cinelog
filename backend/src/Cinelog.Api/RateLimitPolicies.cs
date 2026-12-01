using System.Threading.RateLimiting;

namespace Cinelog.Api;

public static class RateLimitPolicies
{
    /// <summary>Giriş/qeydiyyat: bir IP-dən dəqiqədə 10 sorğu. Parol təxmin etmə (brute force) hücumuna qarşı.</summary>
    public const string Auth = "auth";

    /// <summary>
    /// Film axtarışı/idxalı: bir IP-dən dəqiqədə 60 sorğu. Bu endpoint-lər anonimdir və TMDB-yə gedir;
    /// limitsiz qalsa, bir skript ortaq TMDB kvotasını tükədər və axtarış hamı üçün dayanar.
    /// </summary>
    public const string Titles = "titles";

    /// <summary>Mesaj göndərmə: bir istifadəçidən dəqiqədə 30 (spam-a qarşı).</summary>
    public const string Messages = "messages";

    public static IServiceCollection AddCinelogRateLimiting(this IServiceCollection services, IConfiguration configuration)
    {
        // Testlərdə limitlər böyüdülür (bir testdə onlarla sorğu olur). Standart: auth 10, titles 60.
        var authPermitLimit = configuration.GetValue("RateLimiting:AuthPermitLimit", 10);
        var titlesPermitLimit = configuration.GetValue("RateLimiting:TitlesPermitLimit", 60);
        var messagesPermitLimit = configuration.GetValue("RateLimiting:MessagesPermitLimit", 30);

        services.AddRateLimiter(options =>
        {
            options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
            options.AddPolicy(Auth, context => PerIpPerMinute(context, authPermitLimit));
            options.AddPolicy(Titles, context => PerIpPerMinute(context, titlesPermitLimit));
            // İstifadəçi üzrə (JWT "sub"): eyni IP-dən bir neçə istifadəçi bir-birinə mane olmasın
            options.AddPolicy(Messages, context => RateLimitPartition.GetFixedWindowLimiter(
                partitionKey: context.User.FindFirst("sub")?.Value ?? context.Connection.RemoteIpAddress?.ToString() ?? "unknown",
                factory: _ => new FixedWindowRateLimiterOptions { PermitLimit = messagesPermitLimit, Window = TimeSpan.FromMinutes(1), QueueLimit = 0 }));
        });
        return services;
    }

    private static RateLimitPartition<string> PerIpPerMinute(HttpContext context, int permitLimit) =>
        RateLimitPartition.GetFixedWindowLimiter(
            partitionKey: context.Connection.RemoteIpAddress?.ToString() ?? "unknown",
            factory: _ => new FixedWindowRateLimiterOptions
            {
                PermitLimit = permitLimit,
                Window = TimeSpan.FromMinutes(1),
                QueueLimit = 0
            });
}
