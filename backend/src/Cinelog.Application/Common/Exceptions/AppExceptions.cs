namespace Cinelog.Application.Common.Exceptions;

/// <summary>
/// Application qatının xətaları. API qatında uyğun HTTP status koduna çevrilir:
/// NotFound → 404, Conflict → 409, Unauthorized → 401, EmailNotConfirmed → 403.
/// (Validasiya xətaları FluentValidation.ValidationException ilə → 400.)
/// </summary>
public abstract class AppException(string message) : Exception(message);

public sealed class NotFoundException(string message) : AppException(message);

public sealed class ConflictException(string message) : AppException(message);

public sealed class UnauthorizedException(string message) : AppException(message);

/// <summary>Parol düzdür, amma email hələ təsdiqlənməyib. Frontend "code" sahəsinə görə "linki yenidən göndər" təklif edir.</summary>
/// <summary>Parol düzdür, amma hesab admin tərəfindən bloklanıb (403). Frontend səbəbi və bitmə tarixini göstərir.</summary>
public sealed class AccountBannedException(string message, string reason, DateTime? until) : AppException(message)
{
    public const string Code = "account_banned";
    public string Reason { get; } = reason;
    /// <summary>Boş = daimi ban.</summary>
    public DateTime? Until { get; } = until;
}

public sealed class EmailNotConfirmedException(string message) : AppException(message)
{
    public const string Code = "email_not_confirmed";
}
