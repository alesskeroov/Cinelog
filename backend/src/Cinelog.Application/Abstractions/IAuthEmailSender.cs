using Cinelog.Domain.Entities;

namespace Cinelog.Application.Abstractions;

/// <summary>
/// Auth məktubları: email təsdiqi və parol bərpası. Linki (frontend ünvanı + token) və mətni
/// Infrastructure qurur; dil sorğunun dilidir (CultureInfo.CurrentUICulture).
/// </summary>
public interface IAuthEmailSender
{
    Task SendEmailConfirmationAsync(User user, string token, CancellationToken ct);
    Task SendPasswordResetAsync(User user, string token, CancellationToken ct);
}
