namespace Cinelog.Application.Abstractions;

/// <summary>"İndi sorğunu kim göndərir?" — JWT-dən oxunur (Api qatında həyata keçirilir).</summary>
public interface ICurrentUser
{
    Guid? Id { get; }
    bool IsAuthenticated => Id is not null;

    /// <summary>Daxil olmuş istifadəçinin Id-si; daxil olmayıbsa UnauthorizedException.</summary>
    Guid RequiredId { get; }
}
