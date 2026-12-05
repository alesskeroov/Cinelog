namespace Cinelog.Infrastructure.Email;

/// <summary>
/// appsettings-dəki "Email" bölməsi. SMTP parolu kodda/git-də SAXLANMIR — user-secrets:
///   dotnet user-secrets set "Email:Smtp:Password" "..."
/// Smtp:Host boşdursa məktub göndərilmir, link loga (konsola) yazılır — lokal inkişaf üçün.
/// </summary>
public sealed class EmailOptions
{
    public const string SectionName = "Email";

    /// <summary>Linklərin aparacağı frontend ünvanı (məs. https://cinelog.az).</summary>
    public string FrontendUrl { get; init; } = "http://localhost:5173";

    public string FromAddress { get; init; } = "no-reply@cinelog.local";
    public string FromName { get; init; } = "Cinelog";

    public SmtpOptions Smtp { get; init; } = new();
}

public sealed class SmtpOptions
{
    public string? Host { get; init; }
    public int Port { get; init; } = 587;
    public string? UserName { get; init; }
    public string? Password { get; init; }
    public bool EnableSsl { get; init; } = true;
}
