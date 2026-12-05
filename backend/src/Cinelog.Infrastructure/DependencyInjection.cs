using Cinelog.Application.Abstractions;
using Cinelog.Infrastructure.Email;
using Cinelog.Infrastructure.Identity;
using Cinelog.Infrastructure.Imdb;
using Cinelog.Infrastructure.Matching;
using Cinelog.Infrastructure.Persistence;
using Cinelog.Infrastructure.Storage;
using Cinelog.Infrastructure.Tmdb;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace Cinelog.Infrastructure;

public static class DependencyInjection
{
    /// <summary>
    /// Infrastructure qatının servislərini qeydiyyatdan keçirir:
    /// verilənlər bazası (EF Core + PostgreSQL), vaxt mənbəyi, JWT, parol şifrələmə
    /// və TMDB klienti.
    /// </summary>
    public static IServiceCollection AddInfrastructure(this IServiceCollection services, IConfiguration configuration)
    {
        var connectionString = configuration.GetConnectionString("Database")
            ?? throw new InvalidOperationException("ConnectionStrings:Database tapılmadı.");
        connectionString = Persistence.ConnectionStrings.Normalize(connectionString);

        services.AddDbContext<AppDbContext>(options => options
            .UseNpgsql(connectionString)
            .UseSnakeCaseNamingConvention());   // LogEntries → log_entries, UserId → user_id

        // Application qatı konkret AppDbContext-i yox, IAppDbContext müqaviləsini istəyir
        services.AddScoped<IAppDbContext>(sp => sp.GetRequiredService<AppDbContext>());
        services.AddScoped<IMatchingQueries, MatchingQueries>();

        // Yüklənən fayllar (profil şəkli): hələlik serverin diski
        services.Configure<StorageOptions>(configuration.GetSection(StorageOptions.SectionName));
        services.AddSingleton<IFileStorage, LocalFileStorage>();

        // "İndi saat neçədir?" — testlərdə saxta vaxt vermək üçün birbaşa DateTime.UtcNow yox, TimeProvider
        services.AddSingleton(TimeProvider.System);

        // Auth: JWT parametrləri start zamanı yoxlanır — açar yoxdursa tətbiq ümumiyyətlə açılmır
        services.AddOptions<JwtOptions>()
            .Bind(configuration.GetSection(JwtOptions.SectionName))
            .ValidateDataAnnotations()
            .ValidateOnStart();
        services.AddSingleton<ITokenService, JwtTokenService>();
        services.AddSingleton<IPasswordHasher, PasswordHasher>();

        // Təsdiq / parol bərpası məktubları (Brevo API və ya SMTP; qurulmayıbsa link loga yazılır)
        services.Configure<EmailOptions>(configuration.GetSection(EmailOptions.SectionName));
        services.AddSingleton<IAuthEmailSender, AuthEmailSender>();
        services.AddHttpClient(AuthEmailSender.BrevoClientName, client => client.Timeout = TimeSpan.FromSeconds(10));

        // Google ilə giriş (Google:ClientId boşdursa bağlıdır)
        services.Configure<GoogleOptions>(configuration.GetSection(GoogleOptions.SectionName));
        services.AddSingleton<IGoogleTokenValidator, GoogleTokenValidator>();

        // TMDB: token yoxdursa tətbiq açılmır (user-secrets: Tmdb:ApiReadToken)
        services.AddOptions<TmdbOptions>()
            .Bind(configuration.GetSection(TmdbOptions.SectionName))
            .ValidateDataAnnotations()
            .ValidateOnStart();
        // Typed HttpClient: IHttpClientFactory soket bağlantılarını özü idarə edir
        services.AddHttpClient<ITmdbClient, TmdbClient>(client => client.Timeout = TimeSpan.FromSeconds(10));

        // IMDb reytinqi (OMDb): açar məcburi deyil (user-secrets: Omdb:ApiKey)
        services.Configure<OmdbOptions>(configuration.GetSection(OmdbOptions.SectionName));
        services.AddHttpClient<IImdbRatingClient, OmdbClient>(client => client.Timeout = TimeSpan.FromSeconds(5));

        return services;
    }
}
