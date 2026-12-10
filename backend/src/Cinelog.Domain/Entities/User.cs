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
    /// <summary>Boş sətir = parolu yoxdur (yalnız Google ilə qeydiyyatdan keçib; "Şifrəni unutdum" ilə qoya bilər).</summary>
    public string PasswordHash { get; private set; } = null!;
    /// <summary>Email təsdiqləndiyi an. Boşdursa — istifadəçi hələ linkə klikləməyib və parolla daxil ola bilmir.</summary>
    public DateTime? EmailConfirmedAt { get; private set; }
    /// <summary>Dəyişmək istənilən yeni email: təsdiq linkinə klikləyənə qədər köhnə email qüvvədədir.</summary>
    public string? PendingEmail { get; private set; }
    /// <summary>Google hesabının daimi ID-si ("sub"). Email dəyişsə də eyni qalır.</summary>
    public string? GoogleSubject { get; private set; }
    public string DisplayName { get; private set; } = null!;
    public string? Bio { get; private set; }
    public string? AvatarUrl { get; private set; }
    /// <summary>Profildəki link (məs. instagram). Yalnız http/https.</summary>
    public string? Link { get; private set; }
    /// <summary>Cins (istəyə bağlı). Başqalarına göstərilmir.</summary>
    public Gender? Gender { get; private set; }
    public UserRole Role { get; private set; } = UserRole.User;
    /// <summary>"Kəşfdə görün": false olanda uyğunluq siyahılarında görünmür (profil linklə açılır).</summary>
    public bool IsDiscoverable { get; private set; } = true;

    /// <summary>Profil banneri: istifadəçinin qeyd etdiyi filmlərdən birinin geniş kadrı (TMDB backdrop). Boş = rəngli fon.</summary>
    public Guid? BannerTitleId { get; private set; }
    public Title? BannerTitle { get; private set; }

    /// <summary>Profil rəngi: <see cref="AccentColors"/> siyahısından biri. Boş = standart (teal).</summary>
    public string? AccentColor { get; private set; }

    /// <summary>
    /// İcazə verilən profil rəngləri. Frontend hər açara öz çalarlarını verir.
    /// "none": istifadəçi rəng istəmir — avatarın ətrafında çərçivə və nöqtə göstərilmir.
    /// </summary>
    public static readonly IReadOnlySet<string> AccentColors =
        new HashSet<string> { "teal", "violet", "rose", "amber", "sky", "emerald", "orange", "slate", "none" };
    public DateTime CreatedAt { get; private set; }

    public static User Create(string userName, string email, string passwordHash, DateTime createdAt)
    {
        userName = ValidateUserName(userName);

        return new User
        {
            UserName = userName,
            Email = email.Trim().ToLowerInvariant(),
            PasswordHash = passwordHash,
            DisplayName = userName,
            CreatedAt = createdAt
        };
    }

    /// <summary>
    /// İstifadəçi adı, bio, link və cins. Ayrıca "ad" yoxdur: görünən ad həmişə istifadəçi adıdır
    /// (DisplayName sütunu qalır, amma ona bərabər saxlanılır). Adın tutulub-tutulmadığını servis yoxlayır.
    /// Link-də sxem yoxdursa https:// əlavə olunur; yalnız http/https qəbul edilir.
    /// </summary>
    public void UpdateProfile(string userName, string? bio, string? link, Gender? gender = null)
    {
        if (gender is { } g && !Enum.IsDefined(g))
            throw new DomainException("Belə cins seçimi yoxdur.");
        userName = ValidateUserName(userName);
        bio = string.IsNullOrWhiteSpace(bio) ? null : bio.Trim();
        if (bio?.Length > BioMaxLength)
            throw new DomainException($"Bio {BioMaxLength} simvoldan uzun ola bilməz.");

        UserName = userName;
        DisplayName = userName;
        Bio = bio;
        Link = NormalizeLink(link);
        Gender = gender;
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

    public bool HasPassword => !string.IsNullOrEmpty(PasswordHash);

    public bool IsEmailConfirmed => EmailConfirmedAt is not null;

    public void ConfirmEmail(DateTime now) => EmailConfirmedAt ??= now;

    /// <summary>Yeni emaili gözləməyə qoyur (təsdiq linki servis tərəfindən göndərilir).</summary>
    public void RequestEmailChange(string newEmail)
    {
        newEmail = newEmail.Trim().ToLowerInvariant();
        if (string.Equals(newEmail, Email, StringComparison.OrdinalIgnoreCase))
            throw new DomainException("Bu, onsuz da hazırkı emailindir.");
        PendingEmail = newEmail;
    }

    public void CancelEmailChange() => PendingEmail = null;

    /// <summary>Təsdiq linkinə kliklənib: gözləyən email əsas email olur və təsdiqlənmiş sayılır.</summary>
    public void ApplyEmailChange(DateTime now)
    {
        if (PendingEmail is null) throw new DomainException("Gözləyən email dəyişikliyi yoxdur.");
        Email = PendingEmail;
        PendingEmail = null;
        EmailConfirmedAt = now;
    }

    public void LinkGoogle(string subject) => GoogleSubject = subject;

    public void SetAvatar(string? url) => AvatarUrl = url;

    public void PromoteToAdmin() => Role = UserRole.Admin;

    /// <summary>Admin banı: dolu olanda istifadəçi daxil ola bilmir (yazdıqları görünməyə davam edir).</summary>
    public DateTime? BannedAt { get; private set; }
    /// <summary>Banın bitmə anı. Boş və <see cref="BannedAt"/> dolu = daimi ban.</summary>
    public DateTime? BannedUntil { get; private set; }
    public string? BanReason { get; private set; }
    public Guid? BannedById { get; private set; }

    public const int BanReasonMaxLength = 500;

    public bool IsBanned(DateTime now) => BannedAt != null && (BannedUntil == null || BannedUntil > now);

    /// <summary>Banlayır. Təkrar çağırış köhnə banın üzərinə yazır (müddəti dəyişmək üçün).</summary>
    public void Ban(Guid adminId, string reason, DateTime? until, DateTime now)
    {
        reason = reason?.Trim() ?? "";
        if (reason.Length == 0) throw new DomainException("Ban səbəbi yazılmalıdır.");
        if (reason.Length > BanReasonMaxLength) throw new DomainException($"Ban səbəbi {BanReasonMaxLength} simvoldan uzun ola bilməz.");
        if (until is not null && until <= now) throw new DomainException("Banın bitmə vaxtı gələcəkdə olmalıdır.");

        BannedAt = now;
        BannedUntil = until;
        BanReason = reason;
        BannedById = adminId;
    }

    public void Unban()
    {
        BannedAt = null;
        BannedUntil = null;
        BanReason = null;
        BannedById = null;
    }

    public void SetDiscoverable(bool value) => IsDiscoverable = value;

    /// <summary>Banner filmi və profil rəngi. Filmin istifadəçiyə aid olmasını Application qatı yoxlayır.</summary>
    public void SetAppearance(Guid? bannerTitleId, string? accentColor)
    {
        accentColor = string.IsNullOrWhiteSpace(accentColor) ? null : accentColor.Trim().ToLowerInvariant();
        if (accentColor is not null && !AccentColors.Contains(accentColor))
            throw new DomainException("Belə profil rəngi yoxdur.");
        BannerTitleId = bannerTitleId;
        AccentColor = accentColor;
    }

    /// <summary>3–30 simvol: latın hərfləri, rəqəmlər, '_' və '.' (URL-də /u/ad kimi işlənir).</summary>
    private static string ValidateUserName(string? userName)
    {
        userName = userName?.Trim() ?? string.Empty;
        if (userName.Length is < 3 or > UserNameMaxLength)
            throw new DomainException($"İstifadəçi adı 3–{UserNameMaxLength} simvol olmalıdır.");
        if (!System.Text.RegularExpressions.Regex.IsMatch(userName, "^[a-zA-Z0-9_.]+$"))
            throw new DomainException("İstifadəçi adında yalnız latın hərfləri, rəqəmlər, '_' və '.' ola bilər.");
        return userName;
    }
}
