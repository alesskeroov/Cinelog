using Cinelog.Domain.Entities;

namespace Cinelog.Application.Abstractions;

/// <summary>
/// Auth məktubları: email təsdiqi, parol bərpası, xoş gəldin və "parol dəyişdi". Linki (frontend ünvanı + token) və mətni
/// Infrastructure qurur; dil sorğunun dilidir (CultureInfo.CurrentUICulture).
/// </summary>
public interface IAuthEmailSender
{
    Task SendEmailConfirmationAsync(User user, string token, CancellationToken ct);
    Task SendPasswordResetAsync(User user, string token, CancellationToken ct);

    /// <summary>Hesab aktiv olanda bir dəfə: qeydiyyat təsdiqi, təsdiqsiz qeydiyyat və ya ilk Google girişi.</summary>
    Task SendWelcomeAsync(User user, CancellationToken ct);

    /// <summary>Parol dəyişəndən sonra təhlükəsizlik bildirişi (parametrlərdən və ya bərpa linki ilə).</summary>
    Task SendPasswordChangedAsync(User user, DateTime changedAtUtc, CancellationToken ct);

    /// <summary>Yeni emailə (<see cref="User.PendingEmail"/>) təsdiq linki.</summary>
    Task SendEmailChangeConfirmationAsync(User user, string newEmail, string token, CancellationToken ct);

    /// <summary>Email dəyişəndən sonra KÖHNƏ ünvana təhlükəsizlik bildirişi.</summary>
    Task SendEmailChangedAsync(User user, string oldEmail, DateTime changedAtUtc, CancellationToken ct);
}
