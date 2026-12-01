using Cinelog.Application.Abstractions;
using Cinelog.Infrastructure.Identity;
using Cinelog.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace Cinelog.Infrastructure;

public static class DependencyInjection
{
    /// <summary>
    /// Infrastructure qatının servislərini qeydiyyatdan keçirir:
    /// verilənlər bazası (EF Core + PostgreSQL), vaxt mənbəyi, JWT və parol şifrələmə.
    /// Növbəti addımda TMDB klienti də burada əlavə olunacaq.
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

        // Auth: JWT parametrləri start zamanı yoxlanır — açar yoxdursa tətbiq ümumiyyətlə açılmır
        services.AddOptions<JwtOptions>()
            .Bind(configuration.GetSection(JwtOptions.SectionName))
            .ValidateDataAnnotations()
            .ValidateOnStart();
        services.AddSingleton<ITokenService, JwtTokenService>();
        services.AddSingleton<IPasswordHasher, PasswordHasher>();

        return services;
    }
}
