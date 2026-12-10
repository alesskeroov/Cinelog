using System.Globalization;
using System.Net;
using System.Net.Http.Json;
using System.Net.Mail;
using Cinelog.Application.Abstractions;
using Cinelog.Domain.Entities;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace Cinelog.Infrastructure.Email;

/// <summary>
/// Auth məktubları — təsdiq, parol bərpası, xoş gəldin, parol dəyişdi (az / en / ru — sorğunun dili). Brevo API və ya SMTP ilə göndərilir;
/// heç biri qurulmayıbsa link loga yazılır. Göndərmə xətası istifadəçiyə qaytarılmır — yalnız loga
/// (istifadəçi "yenidən göndər" ilə təkrar cəhd edə bilər).
/// </summary>
internal sealed class AuthEmailSender(
    IOptions<EmailOptions> options,
    IHttpClientFactory httpClientFactory,
    ILogger<AuthEmailSender> logger) : IAuthEmailSender
{
    public const string BrevoClientName = "brevo";

    private readonly EmailOptions _options = options.Value;

    public Task SendEmailConfirmationAsync(User user, string token, CancellationToken ct)
    {
        var link = Link("verify-email", token);
        var t = Texts;
        return SendAsync(user.Email, t.Confirm.Subject, Render(t, ActionMail(t, t.Confirm, user.UserName, link)), link, ct);
    }

    public Task SendPasswordResetAsync(User user, string token, CancellationToken ct)
    {
        var link = Link("reset-password", token);
        var t = Texts;
        return SendAsync(user.Email, t.Reset.Subject, Render(t, ActionMail(t, t.Reset, user.UserName, link)), link, ct);
    }

    public Task SendWelcomeAsync(User user, CancellationToken ct)
    {
        var t = Texts;
        var w = t.Welcome;
        var home = HomeUrl;
        var content = new EmailContent(
            w.Preheader,
            string.Format(CultureInfo.InvariantCulture, w.Heading, user.UserName),
            [w.Body],
            ButtonText: w.Button,
            ButtonUrl: home,
            Bullets: w.Bullets,
            Note: w.Note);
        return SendAsync(user.Email, w.Subject, Render(t, content), home, ct);
    }

    public Task SendPasswordChangedAsync(User user, DateTime changedAtUtc, CancellationToken ct)
    {
        var t = Texts;
        var m = t.PasswordChanged;
        var link = $"{HomeUrl}/forgot-password";
        var when = changedAtUtc.ToString("dd.MM.yyyy, HH:mm", CultureInfo.InvariantCulture) + " (UTC)";
        var content = new EmailContent(
            m.Preheader,
            m.Heading,
            [string.Format(CultureInfo.InvariantCulture, t.Greeting, user.UserName), m.Body],
            ButtonText: m.Button,
            ButtonUrl: link,
            Highlight: $"{t.WhenLabel}: {when}",
            Note: m.Note);
        return SendAsync(user.Email, m.Subject, Render(t, content), link, ct);
    }

    public Task SendEmailChangeConfirmationAsync(User user, string newEmail, string token, CancellationToken ct)
    {
        var link = Link("confirm-email-change", token);
        var t = Texts;
        return SendAsync(newEmail, t.ChangeEmail.Subject, Render(t, ActionMail(t, t.ChangeEmail, user.UserName, link)), link, ct);
    }

    public Task SendEmailChangedAsync(User user, string oldEmail, DateTime changedAtUtc, CancellationToken ct)
    {
        var t = Texts;
        var m = t.EmailChanged;
        var link = $"{HomeUrl}/forgot-password";
        var when = changedAtUtc.ToString("dd.MM.yyyy, HH:mm", CultureInfo.InvariantCulture) + " (UTC)";
        var content = new EmailContent(
            m.Preheader,
            m.Heading,
            [string.Format(CultureInfo.InvariantCulture, t.Greeting, user.UserName), string.Format(CultureInfo.InvariantCulture, m.Body, user.Email)],
            ButtonText: m.Button,
            ButtonUrl: link,
            Highlight: $"{t.WhenLabel}: {when}",
            Note: m.Note);
        return SendAsync(oldEmail, m.Subject, Render(t, content), link, ct);
    }

    private static AuthEmailTexts Texts => AuthEmailTexts.For(CultureInfo.CurrentUICulture);

    private string HomeUrl => _options.FrontendUrl.TrimEnd('/');

    private string Link(string path, string token) =>
        $"{HomeUrl}/{path}?token={Uri.EscapeDataString(token)}";

    /// <summary>Düyməli link məktubu (təsdiq, bərpa): salam + izah + düymə + qeyd + ehtiyat link.</summary>
    private static EmailContent ActionMail(AuthEmailTexts t, AuthEmailTexts.Mail m, string userName, string link) => new(
        m.Preheader,
        m.Heading,
        [string.Format(CultureInfo.InvariantCulture, t.Greeting, userName), m.Body],
        ButtonText: m.Button,
        ButtonUrl: link,
        Note: m.Note,
        FallbackLabel: t.FallbackLabel);

    private string Render(AuthEmailTexts t, EmailContent content) =>
        EmailLayout.Render(content, t.Footer, HomeUrl, t.Lang);

    private async Task SendAsync(string to, string subject, string html, string link, CancellationToken ct)
    {
        if (!string.IsNullOrWhiteSpace(_options.Brevo.ApiKey))
        {
            await SendViaBrevoAsync(to, subject, html, ct);
            return;
        }

        if (!string.IsNullOrWhiteSpace(_options.Smtp.Host))
        {
            await SendViaSmtpAsync(to, subject, html, ct);
            return;
        }

        logger.LogWarning("Email qurulmayıb (Brevo/SMTP) — məktub göndərilmədi. {Subject} → {To}: {Link}", subject, to, link);
    }

    /// <summary>Brevo transactional API: POST /smtp/email (göndərən ünvan Brevo-da təsdiqlənmiş olmalıdır).</summary>
    private async Task SendViaBrevoAsync(string to, string subject, string html, CancellationToken ct)
    {
        try
        {
            var client = httpClientFactory.CreateClient(BrevoClientName);
            using var request = new HttpRequestMessage(HttpMethod.Post, new Uri(new Uri(_options.Brevo.BaseUrl), "smtp/email"))
            {
                Content = JsonContent.Create(new
                {
                    sender = new { name = _options.FromName, email = _options.FromAddress },
                    to = new[] { new { email = to } },
                    subject,
                    htmlContent = html
                })
            };
            request.Headers.Add("api-key", _options.Brevo.ApiKey);
            request.Headers.Accept.ParseAdd("application/json");

            using var response = await client.SendAsync(request, ct);
            if (!response.IsSuccessStatusCode)
            {
                var body = await response.Content.ReadAsStringAsync(ct);
                logger.LogError("Brevo məktubu qəbul etmədi ({Status}): {Subject} → {To}. Cavab: {Body}",
                    (int)response.StatusCode, subject, to, body);
                return;
            }

            logger.LogInformation("Məktub Brevo ilə göndərildi: {Subject} → {To}", subject, to);
        }
        catch (Exception ex) when ((ex is HttpRequestException or TaskCanceledException) && !ct.IsCancellationRequested)
        {
            logger.LogError(ex, "Brevo-ya qoşulmaq alınmadı: {Subject} → {To}", subject, to);
        }
    }

    private async Task SendViaSmtpAsync(string to, string subject, string html, CancellationToken ct)
    {
        var smtp = _options.Smtp;
        try
        {
            using var message = new MailMessage
            {
                From = new MailAddress(_options.FromAddress, _options.FromName),
                Subject = subject,
                Body = html,
                IsBodyHtml = true
            };
            message.To.Add(to);

            using var client = new SmtpClient(smtp.Host, smtp.Port) { EnableSsl = smtp.EnableSsl };
            if (!string.IsNullOrEmpty(smtp.UserName))
                client.Credentials = new NetworkCredential(smtp.UserName, smtp.Password);
            await client.SendMailAsync(message, ct);
        }
        catch (Exception ex) when (ex is SmtpException or InvalidOperationException or FormatException)
        {
            logger.LogError(ex, "Məktub göndərilmədi: {Subject} → {To}", subject, to);
        }
    }
}
