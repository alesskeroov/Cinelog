namespace Cinelog.Infrastructure.Identity;

/// <summary>
/// appsettings-dəki "Google" bölməsi. ClientId Google Cloud Console → APIs &amp; Services → Credentials
/// → OAuth client ID (Web application) yaradılanda verilir. Boşdursa Google ilə giriş bağlıdır.
/// Frontend-də eyni ID VITE_GOOGLE_CLIENT_ID kimi qoyulur.
/// </summary>
public sealed class GoogleOptions
{
    public const string SectionName = "Google";

    public string? ClientId { get; init; }
}
