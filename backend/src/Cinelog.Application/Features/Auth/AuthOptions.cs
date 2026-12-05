namespace Cinelog.Application.Features.Auth;

/// <summary>appsettings-dəki "Auth" bölməsi.</summary>
public sealed class AuthOptions
{
    public const string SectionName = "Auth";

    /// <summary>
    /// true (standart): qeydiyyatdan sonra emailə təsdiq linki gedir, təsdiqlənməyən hesab parolla daxil ola bilmir.
    /// false: köhnə davranış — qeydiyyat dərhal daxil edir (inteqrasiya testləri üçün).
    /// </summary>
    public bool RequireConfirmedEmail { get; init; } = true;
}
