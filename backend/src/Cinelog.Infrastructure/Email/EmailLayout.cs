using System.Net;
using System.Text;

namespace Cinelog.Infrastructure.Email;

/// <summary>Bir məktubun məzmunu. Mətnlər düz mətndir — layout özü HTML-encode edir.</summary>
internal sealed record EmailContent(
    string Preheader,
    string Heading,
    IReadOnlyList<string> Paragraphs,
    string? ButtonText = null,
    string? ButtonUrl = null,
    IReadOnlyList<string>? Bullets = null,
    string? Highlight = null,
    string? Note = null,
    string? FallbackLabel = null);

/// <summary>
/// Bütün məktubların ortaq görünüşü: boz fon, ağ kart, "cinelog." loqosu, yaşıl düymə, alt qeyd.
/// Cədvəl əsaslı və inline stillər — Gmail/Outlook/Apple Mail-də eyni görünsün deyə.
/// </summary>
internal static class EmailLayout
{
    private const string Brand = "#00852b";
    private const string Text = "#1f2937";
    private const string Muted = "#6b7280";
    private const string Border = "#e5e7eb";
    private const string Font = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";

    public static string Render(EmailContent c, string footer, string homeUrl, string lang)
    {
        var body = new StringBuilder();

        body.Append($"""<h1 style="margin:0 0 16px;font-size:22px;line-height:1.3;font-weight:700;color:#111827">{E(c.Heading)}</h1>""");

        foreach (var p in c.Paragraphs)
            body.Append($"""<p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:{Text}">{E(p)}</p>""");

        if (c.Highlight is not null)
            body.Append($"""
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:6px 0 18px">
                  <tr><td style="background:#f9fafb;border:1px solid {Border};border-radius:8px;padding:14px 16px;font-size:14px;line-height:1.5;color:{Text}">{E(c.Highlight)}</td></tr>
                </table>
                """);

        if (c.Bullets is { Count: > 0 })
        {
            body.Append("""<table role="presentation" cellpadding="0" cellspacing="0" style="margin:4px 0 18px">""");
            foreach (var b in c.Bullets)
                body.Append($"""
                    <tr>
                      <td valign="top" style="padding:4px 10px 4px 0;font-size:15px;line-height:1.5;color:{Brand};font-weight:700">&#10003;</td>
                      <td style="padding:4px 0;font-size:15px;line-height:1.5;color:{Text}">{E(b)}</td>
                    </tr>
                    """);
            body.Append("</table>");
        }

        if (c.ButtonText is not null && c.ButtonUrl is not null)
            body.Append($"""
                <table role="presentation" cellpadding="0" cellspacing="0" style="margin:10px 0 24px">
                  <tr><td style="border-radius:8px;background:{Brand}">
                    <a href="{E(c.ButtonUrl)}" target="_blank" style="display:inline-block;padding:13px 28px;font-size:15px;font-weight:600;color:#ffffff;text-decoration:none;border-radius:8px">{E(c.ButtonText)}</a>
                  </td></tr>
                </table>
                """);

        if (c.Note is not null)
            body.Append($"""<p style="margin:0;font-size:13px;line-height:1.6;color:{Muted}">{E(c.Note)}</p>""");

        if (c.FallbackLabel is not null && c.ButtonUrl is not null)
            body.Append($"""
                <div style="margin:22px 0 0;padding-top:18px;border-top:1px solid {Border}">
                  <p style="margin:0 0 6px;font-size:12px;line-height:1.5;color:{Muted}">{E(c.FallbackLabel)}</p>
                  <a href="{E(c.ButtonUrl)}" target="_blank" style="font-size:12px;line-height:1.5;color:{Brand};word-break:break-all">{E(c.ButtonUrl)}</a>
                </div>
                """);

        return $"""
            <!DOCTYPE html>
            <html lang="{lang}">
            <head>
              <meta charset="utf-8">
              <meta name="viewport" content="width=device-width,initial-scale=1">
              <meta name="color-scheme" content="light only">
              <title>{E(c.Heading)}</title>
            </head>
            <body style="margin:0;padding:0;background:#f3f4f6;font-family:{Font}">
              <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent">{E(c.Preheader)}</div>
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f3f4f6">
                <tr><td align="center" style="padding:32px 16px">
                  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px">
                    <tr><td style="padding:0 4px 20px">
                      <a href="{E(homeUrl)}" target="_blank" style="font-size:22px;font-weight:700;letter-spacing:-0.3px;color:#111827;text-decoration:none">cinelog<span style="color:{Brand}">.</span></a>
                    </td></tr>
                    <tr><td style="background:#ffffff;border:1px solid {Border};border-radius:12px;padding:32px 28px 28px;font-family:{Font}">
                      {body}
                    </td></tr>
                    <tr><td style="padding:20px 4px 0;font-size:12px;line-height:1.6;color:#9ca3af;font-family:{Font}">
                      {E(footer)}<br>&copy; {DateTime.UtcNow.Year} Cinelog
                    </td></tr>
                  </table>
                </td></tr>
              </table>
            </body>
            </html>
            """;
    }

    private static string E(string s) => WebUtility.HtmlEncode(s);
}
