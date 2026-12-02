using Cinelog.Application.Abstractions;
using Microsoft.EntityFrameworkCore;

namespace Cinelog.Application.Features.Moderation;

public static class BlockRules
{
    /// <summary>İki nəfər arasında (istənilən istiqamətdə) blok varmı?</summary>
    public static Task<bool> IsBlockedAsync(this IAppDbContext db, Guid a, Guid b, CancellationToken ct) =>
        db.Blocks.AnyAsync(x => (x.BlockerId == a && x.BlockedId == b) || (x.BlockerId == b && x.BlockedId == a), ct);
}
