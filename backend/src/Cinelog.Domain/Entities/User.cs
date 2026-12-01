using Cinelog.Domain.Common;
using Cinelog.Domain.Enums;

namespace Cinelog.Domain.Entities;

public sealed class User : Entity
{
    public const int UserNameMaxLength = 30;
    public const int DisplayNameMaxLength = 60;
    public const int EmailMaxLength = 256;
    public const int BioMaxLength = 300;

    private User() { } // EF Core üçün

    public string UserName { get; private set; } = null!;
    public string Email { get; private set; } = null!;
    public string PasswordHash { get; private set; } = null!;
    public string DisplayName { get; private set; } = null!;
    public string? Bio { get; private set; }
    public string? AvatarUrl { get; private set; }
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

    public void UpdateProfile(string displayName, string? bio, string? avatarUrl)
    {
        displayName = displayName.Trim();
        if (displayName.Length is 0 or > DisplayNameMaxLength)
            throw new DomainException($"Ad 1–{DisplayNameMaxLength} simvol olmalıdır.");
        if (bio?.Length > BioMaxLength)
            throw new DomainException($"Bio {BioMaxLength} simvoldan uzun ola bilməz.");

        DisplayName = displayName;
        Bio = string.IsNullOrWhiteSpace(bio) ? null : bio.Trim();
        AvatarUrl = avatarUrl;
    }

    public void ChangePasswordHash(string passwordHash) => PasswordHash = passwordHash;

    public void PromoteToAdmin() => Role = UserRole.Admin;

    public void SetDiscoverable(bool value) => IsDiscoverable = value;
}
