using Cinelog.Application.Abstractions;
using Microsoft.EntityFrameworkCore;

namespace Cinelog.Application.Common;

/// <summary>İnsan kartları üçün qısa məlumat: bio, qiymətləndirilmiş film sayı, izləyici sayı (bir neçə nəfər üçün birdən).</summary>
public static class PersonStats
{
    public sealed record Stats(string? Bio, int RatedCount, int Followers);

    public static async Task<IReadOnlyDictionary<Guid, Stats>> LoadAsync(IAppDbContext db, IReadOnlyCollection<Guid> ids, CancellationToken ct)
    {
        if (ids.Count == 0) return new Dictionary<Guid, Stats>();

        var bios = await db.Users.Where(u => ids.Contains(u.Id)).Select(u => new { u.Id, u.Bio }).ToListAsync(ct);
        var rated = await db.LogEntries.Where(l => ids.Contains(l.UserId) && l.Rating != null)
            .GroupBy(l => l.UserId).Select(g => new { UserId = g.Key, Count = g.Select(l => l.TitleId).Distinct().Count() })
            .ToDictionaryAsync(x => x.UserId, x => x.Count, ct);
        var followers = await db.Follows.Where(f => ids.Contains(f.FolloweeId))
            .GroupBy(f => f.FolloweeId).Select(g => new { UserId = g.Key, Count = g.Count() })
            .ToDictionaryAsync(x => x.UserId, x => x.Count, ct);

        return bios.ToDictionary(b => b.Id, b => new Stats(b.Bio, rated.GetValueOrDefault(b.Id), followers.GetValueOrDefault(b.Id)));
    }
}
