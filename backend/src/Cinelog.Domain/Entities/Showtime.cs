using Cinelog.Domain.Common;

namespace Cinelog.Domain.Entities;

/// <summary>Kinoteatr seansı: hansı kinoteatrda, hansı film, nə vaxt, hansı dildə.</summary>
public sealed class Showtime : Entity
{
    public const int LanguageMaxLength = 20;
    public const int FormatMaxLength = 20;

    private Showtime() { } // EF Core üçün

    public Guid CinemaId { get; private set; }
    public Cinema Cinema { get; private set; } = null!;
    public Guid TitleId { get; private set; }
    public Title Title { get; private set; } = null!;
    /// <summary>UTC vaxtı. Frontend onu Bakı vaxtına (UTC+4) çevirir.</summary>
    public DateTime StartsAt { get; private set; }
    /// <summary>Məs. "AZ", "RU", "EN", "TR".</summary>
    public string? Language { get; private set; }
    /// <summary>Məs. "2D", "3D", "IMAX".</summary>
    public string? Format { get; private set; }
    public string? TicketUrl { get; private set; }

    public static Showtime Create(Guid cinemaId, Guid titleId, DateTime startsAtUtc, string? language, string? format, string? ticketUrl)
    {
        if (startsAtUtc.Kind != DateTimeKind.Utc)
            throw new DomainException("Seans vaxtı UTC olmalıdır.");

        return new Showtime
        {
            CinemaId = cinemaId,
            TitleId = titleId,
            StartsAt = startsAtUtc,
            Language = language?.Trim().ToUpperInvariant(),
            Format = format?.Trim().ToUpperInvariant(),
            TicketUrl = ticketUrl?.Trim()
        };
    }
}
