using Npgsql;

namespace Cinelog.Infrastructure.Persistence;

/// <summary>
/// Render (və Heroku) bazanı URL kimi verir: postgresql://user:pass@host:port/db.
/// Npgsql isə "Host=...;Username=..." formatını gözləyir — URL gəlsə çeviririk.
/// </summary>
public static class ConnectionStrings
{
    public static string Normalize(string value)
    {
        if (!value.StartsWith("postgres://", StringComparison.OrdinalIgnoreCase) &&
            !value.StartsWith("postgresql://", StringComparison.OrdinalIgnoreCase))
            return value;

        var uri = new Uri(value);
        var userInfo = uri.UserInfo.Split(':', 2);
        var builder = new NpgsqlConnectionStringBuilder
        {
            Host = uri.Host,
            Port = uri.IsDefaultPort || uri.Port <= 0 ? 5432 : uri.Port,
            Database = Uri.UnescapeDataString(uri.AbsolutePath.TrimStart('/')),
            Username = Uri.UnescapeDataString(userInfo[0]),
            Password = userInfo.Length > 1 ? Uri.UnescapeDataString(userInfo[1]) : null,
        };
        // Render-in xarici ünvanı (….render.com) SSL tələb edir; daxili ünvan (dpg-…) üçün lazım deyil
        if (uri.Host.Contains('.'))
            builder.SslMode = SslMode.Require;
        return builder.ConnectionString;
    }
}
