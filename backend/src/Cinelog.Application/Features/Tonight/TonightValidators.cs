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
        RuleFor(x => x.RatingSource).IsInEnum().When(x => x.RatingSource is not null).WithMessage("Reytinq mənbəyi səhvdir.");
        RuleFor(x => x.MinRating).NotNull().When(x => x.RatingSource is not null).WithMessage("Minimum reytinq lazımdır.");
        RuleFor(x => x.MinRating).Null().When(x => x.RatingSource is null).WithMessage("Reytinq mənbəyi lazımdır.");
        RuleFor(x => x.MinRating).InclusiveBetween(1, 10)
            .When(x => x.RatingSource == TonightRatingSource.Imdb && x.MinRating is not null)
            .WithMessage("IMDb reytinqi 1–10 arası olmalıdır.");
        RuleFor(x => x.MinRating).Must(r => r is >= 0.5m and <= 5m && r * 2 % 1 == 0)
            .When(x => x.RatingSource == TonightRatingSource.Cinelog && x.MinRating is not null)
            .WithMessage("Cinelog reytinqi 0.5–5 arası, yarım ulduz addımla olmalıdır.");
        RuleFor(x => x.Exclude!.Count).LessThanOrEqualTo(TonightRules.MaxExclude).When(x => x.Exclude is not null)
            .WithName("exclude").WithMessage($"Ən çox {TonightRules.MaxExclude} film istisna edilə bilər.");
    }
}
