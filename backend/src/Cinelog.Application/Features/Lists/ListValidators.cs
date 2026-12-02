using FluentValidation;

namespace Cinelog.Application.Features.Lists;

// Yalnız sorğunun formasını yoxlayırıq. Uzunluq, limit, təkrar film qaydaları UserList-dədir (DomainException → 400).

public sealed class CreateListRequestValidator : AbstractValidator<CreateListRequest>
{
    public CreateListRequestValidator()
    {
        RuleFor(x => x.Name).NotNull().WithMessage("Siyahının adı boş ola bilməz.");
    }
}

public sealed class UpdateListRequestValidator : AbstractValidator<UpdateListRequest>
{
    public UpdateListRequestValidator()
    {
        RuleFor(x => x.Name).NotNull().WithMessage("Siyahının adı boş ola bilməz.");
        RuleFor(x => x.Items).NotNull().WithMessage("Film siyahısı göndərilməyib.");
    }
}
