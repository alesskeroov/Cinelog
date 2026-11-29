using Cinelog.Application.Abstractions;
using Cinelog.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace Cinelog.Infrastructure;

public static class DependencyInjection
{
    /// <summary>
    /// Infrastructure qatının servislərini qeydiyyatdan keçirir:
    /// verilənlər bazası (EF Core + PostgreSQL) və vaxt mənbəyi.
    /// Növbəti addımlarda TMDB klienti və JWT də burada əlavə olunacaq.
    /// </summary>
    public static IServiceCollection AddInfrastructure(this IServiceCollection services, IConfiguration configuration)
    {
        var connectionString = configuration.GetConnectionString("Database")
            ?? throw new InvalidOperationException("ConnectionStrings:Database tapılmadı.");

        services.AddDbContext<AppDbContext>(options => options
            .UseNpgsql(connectionString)
            .UseSnakeCaseNamingConvention());   // LogEntries → log_entries, UserId → user_id

        // Application qatı konkret AppDbContext-i yox, IAppDbContext müqaviləsini istəyir
        services.AddScoped<IAppDbContext>(sp => sp.GetRequiredService<AppDbContext>());

        // "İndi saat neçədir?" — testlərdə saxta vaxt vermək üçün birbaşa DateTime.UtcNow yox, TimeProvider
        services.AddSingleton(TimeProvider.System);

        return services;
    }
}
