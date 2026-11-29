using Microsoft.Extensions.DependencyInjection;

namespace Cinelog.Application;

public static class DependencyInjection
{
    /// <summary>
    /// Application qatının servislərini qeydiyyatdan keçirir.
    /// Növbəti addımlarda TitleService, LogService və s. burada əlavə olunacaq.
    /// </summary>
    public static IServiceCollection AddApplication(this IServiceCollection services)
    {
        return services;
    }
}
