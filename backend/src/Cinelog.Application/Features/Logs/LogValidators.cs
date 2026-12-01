using Cinelog.Domain.Entities;
using FluentValidation;

namespace Cinelog.Application.Features.Logs;

// Reytinq və tarix qaydaları domain-dədir (LogEntry) — burada təkrarlamırıq.
// Validator yalnız "forma" səhvlərini tutur: boş Id, həddən uzun mətn.

public sealed class CreateLogRequestValidator : AbstractValidator<CreateLogRequest>
{
    public CreateLogRequestValidator()
    {
        RuleFor(x => x.TitleId).NotEmpty().WithMessage("Başlıq seçilməyib.");
        RuleFor(x => x.Review).MaximumLength(LogEntry.ReviewMaxLength)
            .WithMessage($"Rəy {LogEntry.ReviewMaxLength} simvoldan uzun ola bilməz.");
    }
}

public sealed class UpdateLogRequestValidator : AbstractValidator<UpdateLogRequest>
{
    public UpdateLogRequestValidator()
    {
        RuleFor(x => x.Review).MaximumLength(LogEntry.ReviewMaxLength)
            .WithMessage($"Rəy {LogEntry.ReviewMaxLength} simvoldan uzun ola bilməz.");
    }
}
