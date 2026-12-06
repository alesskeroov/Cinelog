using Cinelog.Application.Abstractions;
using Cinelog.Application.Common.Exceptions;
using Cinelog.Domain.Common;
using System.Globalization;
using FluentValidation;
using Microsoft.AspNetCore.Localization;
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc;

namespace Cinelog.Api.Infrastructure;

/// <summary>
/// Bütün xətaları tutub vahid ProblemDetails JSON-una çevirir.
/// Gözlənilən xətalar (validasiya, tapılmadı...) uyğun status alır;
/// gözlənilməz xətalar 500 olur və detalı istifadəçiyə göstərilmir (yalnız loga yazılır).
/// </summary>
internal sealed class GlobalExceptionHandler(IProblemDetailsService problemDetails, ILogger<GlobalExceptionHandler> logger)
    : IExceptionHandler
{
    public async ValueTask<bool> TryHandleAsync(HttpContext context, Exception exception, CancellationToken ct)
    {
        var problem = exception switch
        {
            ValidationException ve => new ValidationProblemDetails(
                ve.Errors
                    .GroupBy(e => ToCamelCase(e.PropertyName))
                    .ToDictionary(g => g.Key, g => g.Select(e => e.ErrorMessage).ToArray()))
            {
                Status = StatusCodes.Status400BadRequest,
                Title = "Məlumatlar düzgün deyil."
            },
            DomainException => new ProblemDetails { Status = StatusCodes.Status400BadRequest, Title = "Məlumatlar düzgün deyil.", Detail = exception.Message },
            NotFoundException => new ProblemDetails { Status = StatusCodes.Status404NotFound, Title = "Tapılmadı.", Detail = exception.Message },
            ConflictException => new ProblemDetails { Status = StatusCodes.Status409Conflict, Title = "Konflikt.", Detail = exception.Message },
            EmailNotConfirmedException => new ProblemDetails
            {
                Status = StatusCodes.Status403Forbidden, Title = "İcazə yoxdur.", Detail = exception.Message,
                Extensions = { ["code"] = EmailNotConfirmedException.Code }
            },
            AccountBannedException banned => new ProblemDetails
            {
                Status = StatusCodes.Status403Forbidden, Title = "İcazə yoxdur.", Detail = exception.Message,
                Extensions = { ["code"] = AccountBannedException.Code, ["reason"] = banned.Reason, ["until"] = banned.Until }
            },
            UnauthorizedException => new ProblemDetails { Status = StatusCodes.Status401Unauthorized, Title = "İcazə yoxdur.", Detail = exception.Message },
            // Detalı (TMDB-nin daxili xətası) istifadəçiyə göstərmirik
            TmdbUnavailableException => new ProblemDetails { Status = StatusCodes.Status503ServiceUnavailable, Title = "Film xidməti hazırda əlçatan deyil." },
            _ => null
        };

        if (problem is null)
        {
            logger.LogError(exception, "Gözlənilməz xəta");
            problem = new ProblemDetails { Status = StatusCodes.Status500InternalServerError, Title = "Serverdə xəta baş verdi." };
        }

        Localize(problem, context);

        context.Response.StatusCode = problem.Status!.Value;
        return await problemDetails.TryWriteAsync(new ProblemDetailsContext
        {
            HttpContext = context,
            ProblemDetails = problem,
            Exception = exception
        });
    }

    /// <summary>Başlıq, detal və sahə xətaları sorğunun dilinə (Accept-Language) çevrilir.</summary>
    private static void Localize(ProblemDetails problem, HttpContext context)
    {
        var culture = context.Features.Get<IRequestCultureFeature>()?.RequestCulture.UICulture ?? CultureInfo.CurrentUICulture;
        problem.Title = MessageLocalizer.Localize(problem.Title, culture);
        problem.Detail = MessageLocalizer.Localize(problem.Detail, culture);
        if (problem is ValidationProblemDetails validation)
            foreach (var key in validation.Errors.Keys.ToList())
                validation.Errors[key] = validation.Errors[key].Select(m => MessageLocalizer.Localize(m, culture)!).ToArray();
    }

    private static string ToCamelCase(string name) =>
        string.IsNullOrEmpty(name) ? name : char.ToLowerInvariant(name[0]) + name[1..];
}
