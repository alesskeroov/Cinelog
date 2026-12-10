using System.Text.RegularExpressions;
using Cinelog.Application.Abstractions;
using Cinelog.Application.Common.Exceptions;
using Cinelog.Domain.Common;
using Cinelog.Domain.Entities;
using Cinelog.Domain.Enums;
using FluentValidation;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

namespace Cinelog.Application.Features.Auth;

public sealed class AuthService(
    IAppDbContext db,
    IPasswordHasher passwordHasher,
    ITokenService tokenService,
    ICurrentUser currentUser,
    TimeProvider time,
    IAuthEmailSender emails,
    IGoogleTokenValidator google,
    IOptions<AuthOptions> options,
    IValidator<RegisterRequest> registerValidator,
    IValidator<LoginRequest> loginValidator,
    IValidator<EmailRequest> emailValidator,
    IValidator<ResetPasswordRequest> resetValidator,
    IValidator<ChangeEmailRequest> changeEmailValidator)
{
    // Səbəbi açıqlamırıq: "belə email yoxdur" desək, kənar şəxs hansı emailin qeydiyyatda olduğunu öyrənər
    private const string InvalidCredentials = "Email/istifadəçi adı və ya parol səhvdir.";
    private const string InvalidSession = "Sessiya etibarsızdır. Yenidən daxil olun.";
    private const string InvalidLink = "Link etibarsızdır və ya vaxtı keçib.";
    private const string EmailNotConfirmed = "Email hələ təsdiqlənməyib. Poçt qutundakı linkə klikləyin.";
    private const string AccountBanned = "Hesabınız bloklanıb.";
    private const string EmailTaken = "Bu email ilə artıq qeydiyyat var.";

    private static readonly TimeSpan ConfirmationLifetime = TimeSpan.FromHours(24);
    private static readonly TimeSpan ResetLifetime = TimeSpan.FromHours(1);
    /// <summary>Eyni məqsədli məktub bu müddətdə bir dəfədən çox getmir (spam / poçt qutusunu doldurmağa qarşı).</summary>
    private static readonly TimeSpan ResendCooldown = TimeSpan.FromMinutes(1);
    /// <summary>"Məni xatırla" seçilməyəndə refresh tokenin server tərəfdə ömrü.</summary>
    private static readonly TimeSpan SessionOnlyLifetime = TimeSpan.FromDays(1);

    private DateTime Now => time.GetUtcNow().UtcDateTime;
    private bool RequireConfirmedEmail => options.Value.RequireConfirmedEmail;

    public async Task<RegisterResult> RegisterAsync(RegisterRequest request, CancellationToken ct)
    {
        await registerValidator.ValidateAndThrowAsync(request, ct);

        var userName = request.UserName.Trim();
        var email = request.Email.Trim().ToLowerInvariant();

        // citext sütunu olduğu üçün müqayisə böyük/kiçik hərfə həssas deyil
        if (await db.Users.AnyAsync(u => u.UserName == userName, ct))
            throw new ConflictException("Bu istifadəçi adı artıq tutulub.");
        if (await db.Users.AnyAsync(u => u.Email == email, ct))
            throw new ConflictException("Bu email ilə artıq qeydiyyat var.");

        var user = User.Create(userName, email, passwordHash: string.Empty, Now);
        user.ChangePasswordHash(passwordHasher.Hash(user, request.Password));
        db.Users.Add(user);

        if (!RequireConfirmedEmail)
        {
            var session = IssueTokens(user, persistent: true);
            await db.SaveChangesAsync(ct);
            await emails.SendWelcomeAsync(user, ct);
            return new RegisterResult(session, email);
        }

        var token = CreateUserToken(user, UserTokenPurpose.EmailConfirmation, ConfirmationLifetime);
        await db.SaveChangesAsync(ct);
        await emails.SendEmailConfirmationAsync(user, token, ct);
        return new RegisterResult(null, email);
    }

    public async Task<AuthResult> LoginAsync(LoginRequest request, CancellationToken ct)
    {
        await loginValidator.ValidateAndThrowAsync(request, ct);

        var login = request.Login.Trim();
        var user = login.Contains('@')
            ? await db.Users.FirstOrDefaultAsync(u => u.Email == login.ToLowerInvariant(), ct)
            : await db.Users.FirstOrDefaultAsync(u => u.UserName == login, ct);

        // Yalnız Google ilə qeydiyyatdan keçənin parolu yoxdur — parolla giriş alınmır
        if (user is null || !user.HasPassword || !passwordHasher.Verify(user, request.Password, out var needsRehash))
            throw new UnauthorizedException(InvalidCredentials);

        // Parol düz olandan SONRA: kənar şəxs emailin təsdiq vəziyyətini parolsuz öyrənə bilməsin
        if (RequireConfirmedEmail && !user.IsEmailConfirmed)
            throw new EmailNotConfirmedException(EmailNotConfirmed);

        // Parol düz olandan SONRA: ban səbəbi yalnız parolu bilənə açılır
        EnsureNotBanned(user);

        if (needsRehash)
            user.ChangePasswordHash(passwordHasher.Hash(user, request.Password));

        var result = IssueTokens(user, request.RememberMe);
        await db.SaveChangesAsync(ct);
        return result;
    }

    /// <summary>Təsdiq linkini yenidən göndərir. Email olub-olmamasından asılı olmayaraq eyni cavab.</summary>
    public async Task ResendConfirmationAsync(EmailRequest request, CancellationToken ct)
    {
        await emailValidator.ValidateAndThrowAsync(request, ct);
        var email = request.Email.Trim().ToLowerInvariant();
        var user = await db.Users.FirstOrDefaultAsync(u => u.Email == email, ct);
        if (user is null || user.IsEmailConfirmed) return;
        if (await SentRecentlyAsync(user.Id, UserTokenPurpose.EmailConfirmation, ct)) return;

        var token = CreateUserToken(user, UserTokenPurpose.EmailConfirmation, ConfirmationLifetime);
        await db.SaveChangesAsync(ct);
        await emails.SendEmailConfirmationAsync(user, token, ct);
    }

    /// <summary>Emaildəki linkdən gələn token: email təsdiqlənir və istifadəçi dərhal daxil olur.</summary>
    public async Task<AuthResult> ConfirmEmailAsync(TokenRequest request, CancellationToken ct)
    {
        var stored = await FindUsableTokenAsync(request.Token, UserTokenPurpose.EmailConfirmation, ct);
        EnsureNotBanned(stored.User);
        stored.MarkUsed(Now);
        stored.User.ConfirmEmail(Now);
        var result = IssueTokens(stored.User, persistent: true);
        await db.SaveChangesAsync(ct);
        await emails.SendWelcomeAsync(stored.User, ct);
        return result;
    }

    /// <summary>"Şifrəni unutdum": emailə bərpa linki. Cavab həmişə eynidir (email qeydiyyatda olmasa da).</summary>
    public async Task ForgotPasswordAsync(EmailRequest request, CancellationToken ct)
    {
        await emailValidator.ValidateAndThrowAsync(request, ct);
        var email = request.Email.Trim().ToLowerInvariant();
        var user = await db.Users.FirstOrDefaultAsync(u => u.Email == email, ct);
        if (user is null) return;
        if (await SentRecentlyAsync(user.Id, UserTokenPurpose.PasswordReset, ct)) return;

        var token = CreateUserToken(user, UserTokenPurpose.PasswordReset, ResetLifetime);
        await db.SaveChangesAsync(ct);
        await emails.SendPasswordResetAsync(user, token, ct);
    }

    /// <summary>
    /// Yeni parol qoyulur. Linkə klikləmək emailin sahibi olmağı sübut edir — email də təsdiqlənir.
    /// Bütün açıq sessiyalar bağlanır (parol oğurlanıbsa, oğru da çıxarılsın).
    /// </summary>
    public async Task ResetPasswordAsync(ResetPasswordRequest request, CancellationToken ct)
    {
        await resetValidator.ValidateAndThrowAsync(request, ct);
        var stored = await FindUsableTokenAsync(request.Token, UserTokenPurpose.PasswordReset, ct);
        var user = stored.User;
        var now = Now;

        user.ChangePasswordHash(passwordHasher.Hash(user, request.Password));
        user.ConfirmEmail(now);

        // Bu istifadəçinin digər bərpa linkləri də işləməsin
        var pending = await db.UserTokens
            .Where(t => t.UserId == user.Id && t.Purpose == UserTokenPurpose.PasswordReset && t.UsedAt == null)
            .ToListAsync(ct);
        foreach (var t in pending) t.MarkUsed(now);
        stored.MarkUsed(now);

        await db.SaveChangesAsync(ct);
        await RevokeAllForUserAsync(user.Id, ct);
        await emails.SendPasswordChangedAsync(user, now, ct);
    }

    /// <summary>
    /// Email dəyişmə: yeni ünvan gözləməyə qoyulur və ora təsdiq linki gedir. Köhnə email linkə klikləyənə qədər
    /// qüvvədədir. Parolu olan hesabda hazırkı parol tələb olunur (oğurlanmış sessiya ilə hesabı ələ keçirməsinlər).
    /// </summary>
    public async Task RequestEmailChangeAsync(ChangeEmailRequest request, CancellationToken ct)
    {
        await changeEmailValidator.ValidateAndThrowAsync(request, ct);
        var user = await db.Users.FirstAsync(u => u.Id == currentUser.RequiredId, ct);
        if (user.HasPassword && (string.IsNullOrEmpty(request.CurrentPassword)
                                 || !passwordHasher.Verify(user, request.CurrentPassword, out _)))
            throw new ValidationException([new FluentValidation.Results.ValidationFailure("currentPassword", "Hazırkı parol səhvdir.")]);

        var email = request.NewEmail.Trim().ToLowerInvariant();
        if (await db.Users.AnyAsync(u => u.Email == email && u.Id != user.Id, ct))
            throw new ConflictException(EmailTaken);
        // Eyni ünvana təkrar sorğu: 1 dəqiqə ərzində yeni məktub getmir (poçt qutusunu doldurmasınlar)
        if (user.PendingEmail == email && await SentRecentlyAsync(user.Id, UserTokenPurpose.EmailChange, ct)) return;

        user.RequestEmailChange(email);   // hazırkı emaillə eynidirsə → DomainException
        await ExpireTokensAsync(user.Id, UserTokenPurpose.EmailChange, ct);   // köhnə ünvanlara gedən linklər işləməsin
        var token = CreateUserToken(user, UserTokenPurpose.EmailChange, ConfirmationLifetime);
        await db.SaveChangesAsync(ct);
        await emails.SendEmailChangeConfirmationAsync(user, email, token, ct);
    }

    /// <summary>Gözləyən email dəyişikliyini ləğv edir (göndərilmiş link də işləməz).</summary>
    public async Task CancelEmailChangeAsync(CancellationToken ct)
    {
        var user = await db.Users.FirstAsync(u => u.Id == currentUser.RequiredId, ct);
        if (user.PendingEmail is null) return;
        user.CancelEmailChange();
        await ExpireTokensAsync(user.Id, UserTokenPurpose.EmailChange, ct);
        await db.SaveChangesAsync(ct);
    }

    /// <summary>
    /// Yeni emaildəki linkin tokeni: email dəyişir. Girişsiz işləyir (link başqa cihazda açıla bilər).
    /// Köhnə ünvana "email dəyişdi" bildirişi gedir.
    /// </summary>
    public async Task ConfirmEmailChangeAsync(TokenRequest request, CancellationToken ct)
    {
        var stored = await FindUsableTokenAsync(request.Token, UserTokenPurpose.EmailChange, ct);
        var user = stored.User;
        if (user.PendingEmail is null) throw new DomainException(InvalidLink);
        var newEmail = user.PendingEmail;
        if (await db.Users.AnyAsync(u => u.Email == newEmail && u.Id != user.Id, ct))
            throw new ConflictException(EmailTaken);

        var oldEmail = user.Email;
        var now = Now;
        user.ApplyEmailChange(now);
        stored.MarkUsed(now);
        try { await db.SaveChangesAsync(ct); }
        catch (DbUpdateException)
        {
            // Eyni anda başqası bu emaillə qeydiyyatdan keçdi (unikal indeks)
            throw new ConflictException(EmailTaken);
        }
        await emails.SendEmailChangedAsync(user, oldEmail, now, ct);
    }

    /// <summary>
    /// Google ilə giriş: əvvəlcə Google ID ilə, sonra təsdiqli email ilə mövcud hesab axtarılır (və bağlanır);
    /// tapılmasa yeni hesab yaradılır (parolsuz, email təsdiqli).
    /// </summary>
    public async Task<AuthResult> GoogleLoginAsync(GoogleLoginRequest request, CancellationToken ct)
    {
        if (!google.IsConfigured)
            throw new DomainException("Google ilə giriş hələ qurulmayıb.");
        if (string.IsNullOrWhiteSpace(request.IdToken))
            throw new UnauthorizedException("Google ilə giriş alınmadı.");

        var identity = await google.ValidateAsync(request.IdToken, ct)
            ?? throw new UnauthorizedException("Google ilə giriş alınmadı.");
        if (!identity.EmailVerified)
            throw new UnauthorizedException("Google hesabının emaili təsdiqlənməyib.");

        var email = identity.Email.Trim().ToLowerInvariant();
        var isNew = false;
        var user = await db.Users.FirstOrDefaultAsync(u => u.GoogleSubject == identity.Subject, ct)
            ?? await db.Users.FirstOrDefaultAsync(u => u.Email == email, ct);

        if (user is null)
        {
            user = User.Create(await GenerateUserNameAsync(email, ct), email, passwordHash: string.Empty, Now);
            db.Users.Add(user);
            isNew = true;
        }
        else EnsureNotBanned(user);

        user.LinkGoogle(identity.Subject);
        user.ConfirmEmail(Now);   // Google emailin sahibini artıq yoxlayıb

        var result = IssueTokens(user, request.RememberMe) with { IsNewUser = isNew };
        await db.SaveChangesAsync(ct);
        if (isNew) await emails.SendWelcomeAsync(user, ct);
        return result;
    }

    /// <summary>
    /// Refresh token rotasiyası: köhnə token ləğv olunur, yenisi verilir ("məni xatırla" seçimi saxlanır).
    /// Artıq ləğv olunmuş token yenidən gəlirsə — bu, oğurlanma əlamətidir:
    /// istifadəçinin BÜTÜN aktiv sessiyaları bağlanır.
    /// </summary>
    public async Task<AuthResult> RefreshAsync(string? refreshToken, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(refreshToken))
            throw new UnauthorizedException(InvalidSession);

        var hash = tokenService.HashRefreshToken(refreshToken);
        var stored = await db.RefreshTokens
            .Include(t => t.User)
            .FirstOrDefaultAsync(t => t.TokenHash == hash, ct);

        if (stored is null)
            throw new UnauthorizedException(InvalidSession);

        if (!stored.IsActive(Now))
        {
            if (stored.RevokedAt is not null)
                await RevokeAllForUserAsync(stored.UserId, ct);
            throw new UnauthorizedException(InvalidSession);
        }

        stored.Revoke(Now);
        // Ban anında token-lər ləğv olunur; bu, ehtiyat yoxlamadır (adi 401, səbəb girişdə görünür)
        if (stored.User.IsBanned(Now))
        {
            await db.SaveChangesAsync(ct);
            throw new UnauthorizedException(InvalidSession);
        }
        var result = IssueTokens(stored.User, stored.IsPersistent);
        await db.SaveChangesAsync(ct);
        return result;
    }

    public async Task LogoutAsync(string? refreshToken, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(refreshToken)) return;

        var hash = tokenService.HashRefreshToken(refreshToken);
        var stored = await db.RefreshTokens.FirstOrDefaultAsync(t => t.TokenHash == hash, ct);
        if (stored is null) return;

        stored.Revoke(Now);
        await db.SaveChangesAsync(ct);
    }

    public async Task<UserDto> GetCurrentUserAsync(CancellationToken ct)
    {
        var user = await db.Users.AsNoTracking().FirstOrDefaultAsync(u => u.Id == currentUser.RequiredId, ct)
            ?? throw new UnauthorizedException(InvalidSession);
        return UserDto.From(user);
    }

    private void EnsureNotBanned(User user)
    {
        if (user.IsBanned(Now))
            throw new AccountBannedException(AccountBanned, user.BanReason!, user.BannedUntil);
    }

    /// <summary>
    /// Auth:AdminEmails siyahısındakı, e-poçtu TƏSDİQLƏNMİŞ hesabı admin edir. Təsdiq şərti RequireConfirmedEmail=false
    /// olanda da qalır: əks halda yad biri sahibin e-poçtu ilə qeydiyyatdan keçib admin ola bilərdi.
    /// </summary>
    private void PromoteIfConfiguredAdmin(User user)
    {
        if (user.Role == UserRole.Admin || !user.IsEmailConfirmed || string.IsNullOrWhiteSpace(options.Value.AdminEmails)) return;
        var isListed = options.Value.AdminEmails
            .Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
            .Any(e => string.Equals(e, user.Email, StringComparison.OrdinalIgnoreCase));
        if (isListed) user.PromoteToAdmin();
    }

    private AuthResult IssueTokens(User user, bool persistent)
    {
        PromoteIfConfiguredAdmin(user);   // yeni JWT Admin rolunu daşısın
        var access = tokenService.CreateAccessToken(user);
        var refreshPlain = tokenService.GenerateRefreshToken();
        var lifetime = persistent ? tokenService.RefreshTokenLifetime : SessionOnlyLifetime;
        var refresh = RefreshToken.Create(user.Id, tokenService.HashRefreshToken(refreshPlain), Now, lifetime, persistent);
        db.RefreshTokens.Add(refresh);

        return new AuthResult(access.Token, access.ExpiresAt, refreshPlain, refresh.ExpiresAt, persistent, UserDto.From(user));
    }

    /// <summary>Təsadüfi token yaradır, bazaya hash-ini əlavə edir (SaveChanges çağıranın işidir), açıq mətni qaytarır.</summary>
    private string CreateUserToken(User user, UserTokenPurpose purpose, TimeSpan lifetime)
    {
        var plain = tokenService.GenerateRefreshToken();
        db.UserTokens.Add(UserToken.Create(user.Id, purpose, tokenService.HashRefreshToken(plain), Now, lifetime));
        return plain;
    }

    private async Task<UserToken> FindUsableTokenAsync(string? token, UserTokenPurpose purpose, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(token) || token.Length > 200)
            throw new DomainException(InvalidLink);
        var hash = tokenService.HashRefreshToken(token.Trim());
        var stored = await db.UserTokens.Include(t => t.User)
            .FirstOrDefaultAsync(t => t.TokenHash == hash && t.Purpose == purpose, ct);
        if (stored is null || !stored.IsUsable(Now))
            throw new DomainException(InvalidLink);
        return stored;
    }

    private async Task ExpireTokensAsync(Guid userId, UserTokenPurpose purpose, CancellationToken ct)
    {
        var pending = await db.UserTokens.Where(t => t.UserId == userId && t.Purpose == purpose && t.UsedAt == null).ToListAsync(ct);
        foreach (var t in pending) t.MarkUsed(Now);
    }

    private Task<bool> SentRecentlyAsync(Guid userId, UserTokenPurpose purpose, CancellationToken ct)
    {
        var since = Now - ResendCooldown;
        return db.UserTokens.AnyAsync(t => t.UserId == userId && t.Purpose == purpose && t.CreatedAt > since, ct);
    }

    /// <summary>Emailin "@"-dan əvvəlki hissəsindən icazəli ad düzəldir; tutulubsa sonuna rəqəm əlavə olunur.</summary>
    private async Task<string> GenerateUserNameAsync(string email, CancellationToken ct)
    {
        var local = Regex.Replace(email.Split('@')[0], "[^a-zA-Z0-9_.]", "");
        if (local.Length < 3) local = "user" + local;
        if (local.Length > 24) local = local[..24];

        var candidate = local;
        for (var i = 0; i < 20 && await db.Users.AnyAsync(u => u.UserName == candidate, ct); i++)
            candidate = $"{local}{Random.Shared.Next(1000, 99999)}";
        return candidate;
    }

    private async Task RevokeAllForUserAsync(Guid userId, CancellationToken ct)
    {
        var now = Now;
        var active = await db.RefreshTokens
            .Where(t => t.UserId == userId && t.RevokedAt == null && t.ExpiresAt > now)
            .ToListAsync(ct);
        foreach (var token in active) token.Revoke(now);
        await db.SaveChangesAsync(ct);
    }
}
