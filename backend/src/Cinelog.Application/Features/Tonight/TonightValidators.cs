using FluentValidation;

namespace Cinelog.Application.Features.Tonight;

public sealed class TonightRequestValidator : AbstractValidator<TonightRequest>
{
    public TonightRequestValidator()
    {
        RuleFor(x => x.Type).IsInEnum().WithMessage("Növ səhvdir.");
        RuleFor(x => x.Genre).GreaterThan(0).When(x => x.Genre is not null).WithMessage("Janr səhvdir.");
        RuleFor(x => x.Decade)
            .Must(d => d is >= 1870 and <= 2090 && d % 10 == 0).When(x => x.Decade is not null)
            .WithMessage("Onillik 10-a bölünən il olmalıdır (məs. 1990).");
    }
}
