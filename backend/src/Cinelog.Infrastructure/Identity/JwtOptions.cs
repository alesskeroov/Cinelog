using System.ComponentModel.DataAnnotations;

namespace Cinelog.Infrastructure.Identity;

/// <summary>appsettings-dəki "Jwt" bölməsi.</summary>
public sealed class JwtOptions
{
    public const string SectionName = "Jwt";

    [Required] public string Issuer { get; init; } = null!;
    [Required] public string Audience { get; init; } = null!;

    /// <summary>İmza açarı. Ən azı 32 simvol. Kodda/git-də SAXLANMIR — user-secrets və ya mühit dəyişəni.</summary>
    [Required, MinLength(32)] public string SigningKey { get; init; } = null!;

    [Range(1, 120)] public int AccessTokenMinutes { get; init; } = 15;
    [Range(1, 365)] public int RefreshTokenDays { get; init; } = 30;
}
