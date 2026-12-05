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
public sealed class EmailNotConfirmedException(string message) : AppException(message)
{
    public const string Code = "email_not_confirmed";
}
