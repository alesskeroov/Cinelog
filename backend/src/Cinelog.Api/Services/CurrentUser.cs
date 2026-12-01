using Cinelog.Application.Abstractions;
using Cinelog.Application.Common.Exceptions;
using Microsoft.IdentityModel.JsonWebTokens;

namespace Cinelog.Api.Services;

/// <summary>Daxil olmuş istifadəçinin Id-sini JWT-nin "sub" claim-indən oxuyur.</summary>
internal sealed class CurrentUser(IHttpContextAccessor accessor) : ICurrentUser
{
    public Guid? Id =>
        Guid.TryParse(accessor.HttpContext?.User.FindFirst(JwtRegisteredClaimNames.Sub)?.Value, out var id) ? id : null;

    public Guid RequiredId => Id ?? throw new UnauthorizedException("Daxil olmaq lazımdır.");
}
