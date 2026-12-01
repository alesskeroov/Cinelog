using Cinelog.Domain.Entities;
using FluentValidation;

namespace Cinelog.Application.Features.Auth;

public sealed class RegisterRequestValidator : AbstractValidator<RegisterRequest>
{
    public RegisterRequestValidator()
    {
        RuleFor(x => x.UserName)
            .NotEmpty().WithMessage("İstifadəçi adı boş ola bilməz.")
            .Length(3, User.UserNameMaxLength).WithMessage($"İstifadəçi adı 3–{User.UserNameMaxLength} simvol olmalıdır.")
            .Matches("^[a-zA-Z0-9_.]+$").WithMessage("İstifadəçi adında yalnız latın hərfləri, rəqəmlər, '_' və '.' ola bilər.");

        RuleFor(x => x.Email)
            .NotEmpty().WithMessage("Email boş ola bilməz.")
            .MaximumLength(User.EmailMaxLength)
            .EmailAddress().WithMessage("Email düzgün formatda deyil.");

        RuleFor(x => x.Password)
            .NotEmpty().WithMessage("Parol boş ola bilməz.")
            .MinimumLength(8).WithMessage("Parol ən azı 8 simvol olmalıdır.")
            .MaximumLength(128)
            .Matches("[a-zA-Z]").WithMessage("Parolda ən azı bir hərf olmalıdır.")
            .Matches("[0-9]").WithMessage("Parolda ən azı bir rəqəm olmalıdır.");
    }
}

public sealed class LoginRequestValidator : AbstractValidator<LoginRequest>
{
    public LoginRequestValidator()
    {
        RuleFor(x => x.Login).NotEmpty().WithMessage("Email və ya istifadəçi adı boş ola bilməz.").MaximumLength(User.EmailMaxLength);
        RuleFor(x => x.Password).NotEmpty().WithMessage("Parol boş ola bilməz.").MaximumLength(128);
    }
}
