using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace Cinelog.Infrastructure.Persistence;

public static class MigrationExtensions
{
    /// <summary>
    /// Tətbiq olunmamış migration-ları bazaya tətbiq edir.
    /// Yalnız Development-də çağırılır — production-da migration ayrıca, nəzarətli şəkildə işlədilir.
    /// </summary>
    public static async Task ApplyMigrationsAsync(this IServiceProvider services)
    {
        await using var scope = services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        await db.Database.MigrateAsync();
    }
}
