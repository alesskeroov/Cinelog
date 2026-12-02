using Cinelog.Domain.Common;
using Cinelog.Domain.Enums;

namespace Cinelog.Domain.Entities;

public sealed class User : Entity
{
    public const int UserNameMaxLength = 30;
    public const int DisplayNameMaxLength = 60;
    public const int EmailMaxLength = 256;
    public const int BioMaxLength = 300;
    public const int LinkMaxLength = 200;

    private User() { } // EF Core üçün

    public string UserName { get; private set; } = null!;
    public string Email { get; private set; } = null!;
    public string PasswordHash { get; private set; } = null!;
    public string DisplayName { get; private set; } = null!;
    public string? Bio { get; private set; }
    public string? AvatarUrl { get; private set; }
    /// <summary>Profildəki link (məs. instagram). Yalnız http/https.</summary>
    public string? Link { get; private set; }
    public UserRole Role { get; private set; } = UserRole.User;
    /// <summary>"Kəşfdə görün": false olanda uyğunluq siyahılarında görünmür (profil linklə açılır).</summary>
    public bool IsDiscoverable { get; private set; } = true;
    public DateTime CreatedAt { get; private set; }

    public static User Create(string userName, string email, string passwordHash, DateTime createdAt)
    {
        userName = userName.Trim();
        if (userName.Length is < 3 or > UserNameMaxLength)
            throw new DomainException($"İstifadəçi adı 3–{UserNameMaxLength} simvol olmalıdır.");

        return new User
        {
            UserName = userName,
            Email = email.Trim().ToLowerInvariant(),
            PasswordHash = passwordHash,
            DisplayName = userName,
            CreatedAt = createdAt
        };
    }

    /// <summary>Ad, bio və link. Link-də sxem yoxdursa https:// əlavə olunur; yalnız http/https qəbul edilir.</summary>
    public void UpdateProfile(string displayName, string? bio, string? link)
    {
        displayName = displayName.Trim();
        if (displayName.Length is 0 or > DisplayNameMaxLength)
            throw new DomainException($"Ad 1–{DisplayNameMaxLength} simvol olmalıdır.");
        bio = string.IsNullOrWhiteSpace(bio) ? null : bio.Trim();
        if (bio?.Length > BioMaxLength)
            throw new DomainException($"Bio {BioMaxLength} simvoldan uzun ola bilməz.");

        DisplayName = displayName;
        Bio = bio;
        Link = NormalizeLink(link);
    }

    private static string? NormalizeLink(string? link)
    {
        if (string.IsNullOrWhiteSpace(link)) return null;
        link = link.Trim();
        // "instagram.com/x" → "https://instagram.com/x"; amma "javascript:..." kimi sxemlər qalır və rədd edilir
        if (!link.Contains("://", StringComparison.Ordinal) && !link.Contains(':')) link = "https://" + link;

        if (link.Length > LinkMaxLength
            || !Uri.TryCreate(link, UriKind.Absolute, out var uri)
            || (uri.Scheme != Uri.UriSchemeHttp && uri.Scheme != Uri.UriSchemeHttps)
            || !uri.Host.Contains('.'))
            throw new DomainException("Link düzgün deyil (məs. instagram.com/ad).");
        return uri.ToString();
    }

    public void ChangePasswordHash(string passwordHash) => PasswordHash = passwordHash;

    public void SetAvatar(string? url) => AvatarUrl = url;

    public void PromoteToAdmin() => Role = UserRole.Admin;

    public void SetDiscoverable(bool value) => IsDiscoverable = value;
}
