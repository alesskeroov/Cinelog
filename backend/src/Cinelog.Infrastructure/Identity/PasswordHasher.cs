using Cinelog.Domain.Entities;
using Microsoft.AspNetCore.Identity;
using IAppPasswordHasher = Cinelog.Application.Abstractions.IPasswordHasher;

namespace Cinelog.Infrastructure.Identity;

/// <summary>
/// ASP.NET Identity-nin PasswordHasher-i: PBKDF2 + HMAC-SHA512, 100 000 iterasiya, təsadüfi "duz" (salt).
/// Parolu özümüz şifrələmirik — sınaqdan keçmiş hazır alqoritm daha təhlükəsizdir.
/// </summary>
internal sealed class PasswordHasher : IAppPasswordHasher
{
    private readonly PasswordHasher<User> _inner = new();

    public string Hash(User user, string password) => _inner.HashPassword(user, password);

    public bool Verify(User user, string password, out bool needsRehash)
    {
        var result = _inner.VerifyHashedPassword(user, user.PasswordHash, password);
        needsRehash = result == PasswordVerificationResult.SuccessRehashNeeded;
        return result is PasswordVerificationResult.Success or PasswordVerificationResult.SuccessRehashNeeded;
    }
}
