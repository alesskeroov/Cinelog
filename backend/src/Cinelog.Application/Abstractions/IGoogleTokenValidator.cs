namespace Cinelog.Application.Abstractions;

/// <summary>Google "Sign in with Google" düyməsinin verdiyi ID tokeni yoxlayır (imza, audience, vaxt).</summary>
public interface IGoogleTokenValidator
{
    /// <summary>Google:ClientId qurulubmu. Qurulmayıbsa Google ilə giriş bağlıdır.</summary>
    bool IsConfigured { get; }

    /// <summary>Token etibarlıdırsa Google hesabının məlumatı, deyilsə null.</summary>
    Task<GoogleIdentity?> ValidateAsync(string idToken, CancellationToken ct);
}

public sealed record GoogleIdentity(string Subject, string Email, bool EmailVerified);
