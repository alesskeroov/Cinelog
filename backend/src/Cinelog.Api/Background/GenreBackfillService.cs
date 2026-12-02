using Cinelog.Application.Abstractions;
using Cinelog.Application.Features.Titles;

namespace Cinelog.Api.Background;

/// <summary>
/// Tətbiq açılanda bir dəfə işləyir: janr sahəsi əlavə olunmazdan əvvəl bazaya yazılmış başlıqların
/// janrlarını TMDB-dən doldurur. Yeni başlıqlar janrla birlikdə yazılır, ona görə bu iş tezliklə boşa çıxır.
/// TMDB əlçatmazdırsa sadəcə dayanır — növbəti açılışda yenidən cəhd edir.
/// </summary>
public sealed class GenreBackfillService(IServiceScopeFactory scopes, ILogger<GenreBackfillService> logger) : BackgroundService
{
    private const int BatchSize = 25;

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        Guid? cursor = null;
        var batches = 0;
        try
        {
            do
            {
                // Hər partiya öz scope-unda: DbContext uzun müddət yaddaşda qalmasın
                await using var scope = scopes.CreateAsyncScope();
                var titles = scope.ServiceProvider.GetRequiredService<TitleService>();
                cursor = await titles.BackfillGenresAsync(cursor, BatchSize, stoppingToken);
                if (cursor is not null) batches++;
            } while (cursor is not null && !stoppingToken.IsCancellationRequested);

            if (batches > 0) logger.LogInformation("Janr doldurma bitdi: {Batches} partiya", batches);
        }
        catch (TmdbUnavailableException ex)
        {
            logger.LogWarning(ex, "Janr doldurma dayandı: TMDB əlçatmazdır");
        }
        catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested)
        {
            // Tətbiq bağlanır
        }
    }
}
