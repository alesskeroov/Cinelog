using Cinelog.Application.Abstractions;
using Cinelog.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace Cinelog.Infrastructure.Matching;

/// <summary>
/// Uyğunluq SQL-ləri. "Hər film üçün son reytinq" LINQ ilə səmərəli tərcümə olunmur,
/// ona görə PostgreSQL-in DISTINCT ON imkanından birbaşa istifadə edirik.
/// Parametrlər NpgsqlParameter ilə ötürülür — SQL injection mümkün deyil.
/// Sütun adları snake_case-dir: EF-in adlandırma konvensiyası nəticə tiplərinə də tətbiq olunur.
/// </summary>
internal sealed class MatchingQueries(AppDbContext db) : IMatchingQueries
{
    // Hər (istifadəçi, film) üçün ən son REYTİNQLİ qeyd
    private const string LatestRatings = """
        latest AS (
            SELECT DISTINCT ON (l.user_id, l.title_id) l.user_id, l.title_id, l.rating
            FROM log_entries l
            WHERE l.rating IS NOT NULL
            ORDER BY l.user_id, l.title_id, l.created_at DESC, l.id DESC
        )
        """;

    // Sıralama üçün "güvən" düzəlişi (Bayes ortalaması): hər cütə əlavə olaraq ShrinkWeight sayda
    // ShrinkPrior oxşarlıqlı "xəyali" film qoşulur. Az ortaq filmli cütün balı orta dəyərə çəkilir,
    // çox ortaq filmli cüt isə öz real ortalamasına yaxın qalır. Göstərilən faiz (percent) dəyişmir.
    private const int ShrinkWeight = 5;
    private const double ShrinkPrior = 0.6;

    public async Task<IReadOnlyList<MatchRow>> FindMatchesAsync(Guid me, int minShared, int take, CancellationToken ct) =>
        await db.Database.SqlQueryRaw<MatchRow>($"""
            WITH {LatestRatings}
            SELECT o.user_id AS user_id,
                   ROUND(AVG(1 - ABS(m.rating - o.rating) / 4.5) * 100)::int AS percent,
                   COUNT(*)::int AS shared_count
            FROM latest m
            JOIN latest o ON o.title_id = m.title_id AND o.user_id <> m.user_id
            JOIN users u ON u.id = o.user_id
            WHERE m.user_id = @p0 AND u.is_discoverable
              AND NOT EXISTS (SELECT 1 FROM blocks b
                              WHERE (b.blocker_id = @p0 AND b.blocked_id = o.user_id)
                                 OR (b.blocked_id = @p0 AND b.blocker_id = o.user_id))
            GROUP BY o.user_id
            HAVING COUNT(*) >= @p1
            ORDER BY (SUM(1 - ABS(m.rating - o.rating) / 4.5) + @p3 * @p4) / (COUNT(*) + @p3) DESC, 3 DESC, 1
            LIMIT @p2
            """, Param("p0", me), Param("p1", minShared), Param("p2", take),
                 Param("p3", ShrinkWeight), Param("p4", (decimal)ShrinkPrior))
            .ToListAsync(ct);

    public async Task<PairRow> GetPairAsync(Guid me, Guid other, CancellationToken ct) =>
        (await db.Database.SqlQueryRaw<PairRow>($"""
            WITH {LatestRatings}
            SELECT COUNT(*)::int AS shared_count,
                   ROUND(AVG(1 - ABS(m.rating - o.rating) / 4.5) * 100)::int AS percent
            FROM latest m
            JOIN latest o ON o.title_id = m.title_id
            WHERE m.user_id = @p0 AND o.user_id = @p1
            """, Param("p0", me), Param("p1", other))
            .ToListAsync(ct)).Single();

    public async Task<IReadOnlyList<SharedTitleRow>> GetSharedTitlesAsync(
        Guid me, IReadOnlyCollection<Guid> others, int perUser, CancellationToken ct)
    {
        if (others.Count == 0) return [];
        return await db.Database.SqlQueryRaw<SharedTitleRow>($"""
            WITH {LatestRatings},
            shared AS (
                SELECT o.user_id AS other_user_id, t.id AS title_id, t.tmdb_id, t.media_type, t.name, t.poster_path,
                       t.release_year, m.rating AS my_rating, o.rating AS their_rating,
                       ROW_NUMBER() OVER (PARTITION BY o.user_id ORDER BY m.rating + o.rating DESC, t.name) AS rn
                FROM latest m
                JOIN latest o ON o.title_id = m.title_id
                JOIN titles t ON t.id = m.title_id
                WHERE m.user_id = @p0 AND o.user_id = ANY(@p1)
            )
            SELECT other_user_id, title_id, tmdb_id, media_type, name, poster_path, release_year, my_rating, their_rating
            FROM shared
            WHERE rn <= @p2
            ORDER BY other_user_id, rn
            """, Param("p0", me), Param("p1", others.ToArray()), Param("p2", perUser))
            .ToListAsync(ct);
    }

    private static Npgsql.NpgsqlParameter Param(string name, object value) => new(name, value);
}
