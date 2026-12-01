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
