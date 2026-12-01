using Cinelog.Domain.Entities;
using FluentValidation;

namespace Cinelog.Application.Features.Users;

public sealed class SetFavoritesRequestValidator : AbstractValidator<SetFavoritesRequest>
{
    public SetFavoritesRequestValidator()
    {
        RuleFor(x => x.TitleIds).NotNull().WithMessage("Film siyahısı boşdur.");
        RuleFor(x => x.TitleIds.Count).LessThanOrEqualTo(FavoriteTitle.MaxCount).WithName("titleIds")
            .WithMessage($"Ən çox {FavoriteTitle.MaxCount} sevimli film seçmək olar.")
            .When(x => x.TitleIds is not null);
        RuleFor(x => x.TitleIds).Must(ids => ids.Distinct().Count() == ids.Count)
            .WithMessage("Eyni film iki dəfə seçilə bilməz.")
            .When(x => x.TitleIds is not null);
    }
}
