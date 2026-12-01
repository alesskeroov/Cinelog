using Cinelog.Domain.Common;

namespace Cinelog.Domain.Entities;

/// <summary>
/// "İzlədim" qeydi: kim, nəyi, nə vaxt izlədi, neçə ulduz verdi, nə yazdı.
/// Eyni başlıq bir neçə dəfə qeyd oluna bilər (yenidən baxış).
/// </summary>
public sealed class LogEntry : Entity
{
    public const int ReviewMaxLength = 5000;
    public const decimal MinRating = 0.5m;
    public const decimal MaxRating = 5m;

    private LogEntry() { } // EF Core üçün

    public Guid UserId { get; private set; }
    public User User { get; private set; } = null!;
    public Guid TitleId { get; private set; }
    public Title Title { get; private set; } = null!;

    /// <summary>Boş = tarix bilinmir (məs. başlanğıc qiymətləndirmədə "nə vaxtsa izləmişəm").</summary>
    public DateOnly? WatchedOn { get; private set; }
    /// <summary>0.5-dən 5-ə qədər, 0.5 addımla. Boş = reytinqsiz qeyd.</summary>
    public decimal? Rating { get; private set; }
    public string? Review { get; private set; }
    public bool ContainsSpoilers { get; private set; }
    public bool IsRewatch { get; private set; }
    public DateTime CreatedAt { get; private set; }
    public DateTime UpdatedAt { get; private set; }

    public static LogEntry Create(
        Guid userId, Guid titleId, DateOnly? watchedOn, decimal? rating,
        string? review, bool containsSpoilers, bool isRewatch, DateTime now)
    {
        var entry = new LogEntry { UserId = userId, TitleId = titleId, CreatedAt = now };
        entry.Update(watchedOn, rating, review, containsSpoilers, isRewatch, now);
        return entry;
    }

    public void Update(DateOnly? watchedOn, decimal? rating, string? review, bool containsSpoilers, bool isRewatch, DateTime now)
    {
        ValidateRating(rating);
        if (review?.Length > ReviewMaxLength)
            throw new DomainException($"Rəy {ReviewMaxLength} simvoldan uzun ola bilməz.");
        if (watchedOn is { } date && date > DateOnly.FromDateTime(now).AddDays(1))
            throw new DomainException("İzləmə tarixi gələcəkdə ola bilməz.");

        WatchedOn = watchedOn;
        Rating = rating;
        Review = string.IsNullOrWhiteSpace(review) ? null : review.Trim();
        ContainsSpoilers = containsSpoilers;
        IsRewatch = isRewatch;
        UpdatedAt = now;
    }

    private static void ValidateRating(decimal? rating)
    {
        if (rating is null) return;
        if (rating < MinRating || rating > MaxRating || rating.Value * 2 % 1 != 0)
            throw new DomainException("Reytinq 0.5 ilə 5 arasında, 0.5 addımla olmalıdır.");
    }
}
