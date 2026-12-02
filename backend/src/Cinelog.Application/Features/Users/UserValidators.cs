using Cinelog.Domain.Entities;
using FluentValidation;

namespace Cinelog.Application.Features.Users;

public sealed class ChangePasswordRequestValidator : AbstractValidator<ChangePasswordRequest>
{
    public ChangePasswordRequestValidator()
    {
        RuleFor(x => x.CurrentPassword).NotEmpty().WithMessage("Hazırkı parolu daxil et.");
        // Qeydiyyatdakı qaydalarla eyni
        RuleFor(x => x.NewPassword)
            .NotEmpty().WithMessage("Yeni parolu daxil et.")
            .MinimumLength(8).WithMessage("Parol ən azı 8 simvol olmalıdır.")
            .MaximumLength(128)
            .Matches("[a-zA-Z]").WithMessage("Parolda ən azı bir hərf olmalıdır.")
            .Matches("[0-9]").WithMessage("Parolda ən azı bir rəqəm olmalıdır.");
    }
}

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
