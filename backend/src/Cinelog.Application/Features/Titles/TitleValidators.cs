using FluentValidation;

namespace Cinelog.Application.Features.Titles;

public sealed class SearchTitlesRequestValidator : AbstractValidator<SearchTitlesRequest>
{
    public const int MinLength = 2;
    public const int MaxLength = 100;

    public SearchTitlesRequestValidator()
    {
        // Boşluqlar sayılmır: "  a  " — 1 simvoldur
        RuleFor(x => (x.Q ?? string.Empty).Trim())
            .Length(MinLength, MaxLength)
            .WithName("q")
            .WithMessage($"Axtarış {MinLength}–{MaxLength} simvol olmalıdır.");
    }
}

public sealed class DiscoverTitlesRequestValidator : AbstractValidator<DiscoverTitlesRequest>
{
    public const int MaxPage = 500;   // TMDB bundan o yana səhifə vermir

    public DiscoverTitlesRequestValidator()
    {
        RuleFor(x => x.MediaType).IsInEnum();
        RuleFor(x => x.Sort).IsInEnum();
        RuleFor(x => x.Page).InclusiveBetween(1, MaxPage).WithMessage($"Səhifə 1–{MaxPage} arasında olmalıdır.");
        RuleFor(x => x.Genre).GreaterThan(0).When(x => x.Genre is not null).WithMessage("Janr səhvdir.");
        RuleFor(x => x.Year).InclusiveBetween(1870, 2100).When(x => x.Year is not null).WithMessage("İl səhvdir.");
        RuleFor(x => x.Decade)
            .Must(d => d is >= 1870 and <= 2090 && d % 10 == 0).When(x => x.Decade is not null)
            .WithMessage("Onillik 10-a bölünən il olmalıdır (məs. 1990).");
        RuleFor(x => x).Must(x => x.Year is null || x.Decade is null)
            .WithName("year").WithMessage("İl və onillik eyni anda seçilə bilməz.");
        RuleFor(x => x.MinRating).InclusiveBetween(0, 10).When(x => x.MinRating is not null)
            .WithMessage("Minimum reytinq 0–10 arasında olmalıdır.");
    }
}
