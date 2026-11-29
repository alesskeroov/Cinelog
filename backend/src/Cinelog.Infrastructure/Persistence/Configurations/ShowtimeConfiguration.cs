using Cinelog.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Cinelog.Infrastructure.Persistence.Configurations;

internal sealed class ShowtimeConfiguration : IEntityTypeConfiguration<Showtime>
{
    public void Configure(EntityTypeBuilder<Showtime> builder)
    {
        builder.HasKey(s => s.Id);

        builder.Property(s => s.Language).HasMaxLength(Showtime.LanguageMaxLength);
        builder.Property(s => s.Format).HasMaxLength(Showtime.FormatMaxLength);
        builder.Property(s => s.TicketUrl).HasMaxLength(500);

        builder.HasOne(s => s.Cinema).WithMany().HasForeignKey(s => s.CinemaId).OnDelete(DeleteBehavior.Cascade);
        builder.HasOne(s => s.Title).WithMany().HasForeignKey(s => s.TitleId).OnDelete(DeleteBehavior.Cascade);

        // "Bu gün hansı seanslar var?" sorğusu üçün
        builder.HasIndex(s => s.StartsAt);
        // Eyni kinoteatrda eyni film eyni vaxtda iki dəfə yazılmasın
        builder.HasIndex(s => new { s.CinemaId, s.TitleId, s.StartsAt }).IsUnique();
    }
}
