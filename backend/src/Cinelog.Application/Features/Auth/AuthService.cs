using Cinelog.Application.Abstractions;
using Cinelog.Application.Common.Exceptions;
using Cinelog.Domain.Entities;
using FluentValidation;
using Microsoft.EntityFrameworkCore;

namespace Cinelog.Application.Features.Auth;

public sealed class AuthService(
    IAppDbContext db,
    IPasswordHasher passwordHasher,
    ITokenService tokenService,
    ICurrentUser currentUser,
    TimeProvider time,
    IValidator<RegisterRequest> registerValidator,
    IValidator<LoginRequest> loginValidator)
{
    // Səbəbi açıqlamırıq: "belə email yoxdur" desək, kənar şəxs hansı emailin qeydiyyatda olduğunu öyrənər
    private const string InvalidCredentials = "Email/istifadəçi adı və ya parol səhvdir.";
    private const string InvalidSession = "Sessiya etibarsızdır. Yenidən daxil olun.";

    private DateTime Now => time.GetUtcNow().UtcDateTime;

    public async Task<AuthResult> RegisterAsync(RegisterRequest request, CancellationToken ct)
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

        var result = IssueTokens(user);
        await db.SaveChangesAsync(ct);
        return result;
    }

    public async Task<AuthResult> LoginAsync(LoginRequest request, CancellationToken ct)
    {
        await loginValidator.ValidateAndThrowAsync(request, ct);

        var login = request.Login.Trim();
        var user = login.Contains('@')
            ? await db.Users.FirstOrDefaultAsync(u => u.Email == login.ToLowerInvariant(), ct)
            : await db.Users.FirstOrDefaultAsync(u => u.UserName == login, ct);

        if (user is null || !passwordHasher.Verify(user, request.Password, out var needsRehash))
            throw new UnauthorizedException(InvalidCredentials);

        if (needsRehash)
            user.ChangePasswordHash(passwordHasher.Hash(user, request.Password));

        var result = IssueTokens(user);
        await db.SaveChangesAsync(ct);
        return result;
    }

    /// <summary>
    /// Refresh token rotasiyası: köhnə token ləğv olunur, yenisi verilir.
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
        var result = IssueTokens(stored.User);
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

    private AuthResult IssueTokens(User user)
    {
        var access = tokenService.CreateAccessToken(user);
        var refreshPlain = tokenService.GenerateRefreshToken();
        var refresh = RefreshToken.Create(user.Id, tokenService.HashRefreshToken(refreshPlain), Now, tokenService.RefreshTokenLifetime);
        db.RefreshTokens.Add(refresh);

        return new AuthResult(access.Token, access.ExpiresAt, refreshPlain, refresh.ExpiresAt, UserDto.From(user));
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
