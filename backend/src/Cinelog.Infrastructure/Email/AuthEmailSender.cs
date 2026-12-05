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
/// Təsdiq və parol bərpası məktubları (az / en / ru — sorğunun dili). Brevo API və ya SMTP ilə göndərilir;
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
        var t = Texts.For(CultureInfo.CurrentUICulture).Confirm;
        return SendAsync(user.Email, t.Subject, Html(user.UserName, t, link), link, ct);
    }

    public Task SendPasswordResetAsync(User user, string token, CancellationToken ct)
    {
        var link = Link("reset-password", token);
        var t = Texts.For(CultureInfo.CurrentUICulture).Reset;
        return SendAsync(user.Email, t.Subject, Html(user.UserName, t, link), link, ct);
    }

    private string Link(string path, string token) =>
        $"{_options.FrontendUrl.TrimEnd('/')}/{path}?token={Uri.EscapeDataString(token)}";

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

    private static string Html(string userName, MailText t, string link)
    {
        var name = WebUtility.HtmlEncode(userName);
        var href = WebUtility.HtmlEncode(link);
        return $"""
            <div style="font-family:Arial,sans-serif;max-width:480px;margin:0 auto;padding:24px;color:#111">
              <h2 style="margin:0 0 16px">Cinelog</h2>
              <p>{string.Format(CultureInfo.InvariantCulture, t.Greeting, name)}</p>
              <p>{t.Body}</p>
              <p style="margin:24px 0">
                <a href="{href}" style="background:#14b8a6;color:#fff;padding:12px 20px;border-radius:8px;text-decoration:none;display:inline-block">{t.Button}</a>
              </p>
              <p style="font-size:13px;color:#666">{t.Ignore}</p>
              <p style="font-size:12px;color:#999;word-break:break-all">{href}</p>
            </div>
            """;
    }

    private sealed record MailText(string Subject, string Greeting, string Body, string Button, string Ignore);

    private sealed record Texts(MailText Confirm, MailText Reset)
    {
        public static Texts For(CultureInfo culture) => culture.TwoLetterISOLanguageName switch
        {
            "en" => En,
            "ru" => Ru,
            _ => Az
        };

        private static readonly Texts Az = new(
            new("Emailini təsdiqlə — Cinelog", "Salam, {0}!",
                "Cinelog-a xoş gəldin. Hesabını aktivləşdirmək üçün emailini təsdiqlə. Link 24 saat etibarlıdır.",
                "Emaili təsdiqlə", "Qeydiyyatdan sən keçməmisənsə, bu məktubu nəzərə alma."),
            new("Parolun bərpası — Cinelog", "Salam, {0}!",
                "Parolunu sıfırlamaq üçün sorğu aldıq. Yeni parol qoymaq üçün düyməyə klikləyin. Link 1 saat etibarlıdır.",
                "Yeni parol qoy", "Bu sorğunu sən göndərməmisənsə, məktubu nəzərə alma — parolun dəyişməyəcək."));

        private static readonly Texts En = new(
            new("Confirm your email — Cinelog", "Hi, {0}!",
                "Welcome to Cinelog. Confirm your email to activate your account. The link is valid for 24 hours.",
                "Confirm email", "If you didn't sign up, you can ignore this email."),
            new("Reset your password — Cinelog", "Hi, {0}!",
                "We received a request to reset your password. Click the button to set a new one. The link is valid for 1 hour.",
                "Set a new password", "If you didn't request this, ignore this email — your password won't change."));

        private static readonly Texts Ru = new(
            new("Подтверди email — Cinelog", "Привет, {0}!",
                "Добро пожаловать в Cinelog. Подтверди email, чтобы активировать аккаунт. Ссылка действует 24 часа.",
                "Подтвердить email", "Если ты не регистрировался, просто проигнорируй это письмо."),
            new("Восстановление пароля — Cinelog", "Привет, {0}!",
                "Мы получили запрос на сброс пароля. Нажми кнопку, чтобы задать новый. Ссылка действует 1 час.",
                "Задать новый пароль", "Если это был не ты, проигнорируй письмо — пароль не изменится."));
    }
}
