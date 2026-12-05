using Cinelog.Application.Abstractions;
using Google.Apis.Auth;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace Cinelog.Infrastructure.Identity;

/// <summary>
/// Google ID tokenini Google-un açıq açarları ilə yoxlayır: imza, issuer (accounts.google.com),
/// audience (bizim ClientId — başqa saytın tokeni keçməsin) və vaxt.
/// </summary>
internal sealed class GoogleTokenValidator(IOptions<GoogleOptions> options, ILogger<GoogleTokenValidator> logger)
    : IGoogleTokenValidator
{
    public bool IsConfigured => !string.IsNullOrWhiteSpace(options.Value.ClientId);

    public async Task<GoogleIdentity?> ValidateAsync(string idToken, CancellationToken ct)
    {
        try
        {
            var payload = await GoogleJsonWebSignature.ValidateAsync(idToken, new GoogleJsonWebSignature.ValidationSettings
            {
                Audience = [options.Value.ClientId!]
            });
            if (string.IsNullOrEmpty(payload.Subject) || string.IsNullOrEmpty(payload.Email)) return null;
            return new GoogleIdentity(payload.Subject, payload.Email, payload.EmailVerified);
        }
        catch (InvalidJwtException ex)
        {
            logger.LogInformation("Google tokeni rədd edildi: {Reason}", ex.Message);
            return null;
        }
    }
}
