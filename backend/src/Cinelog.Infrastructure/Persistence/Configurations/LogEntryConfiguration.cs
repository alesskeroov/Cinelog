using Cinelog.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Cinelog.Infrastructure.Persistence.Configurations;

internal sealed class LogEntryConfiguration : IEntityTypeConfiguration<LogEntry>
{
    public void Configure(EntityTypeBuilder<LogEntry> builder)
    {
        builder.HasKey(l => l.Id);

        builder.Property(l => l.Rating).HasPrecision(2, 1);   // məs. 4.5
        builder.Property(l => l.Review).HasMaxLength(LogEntry.ReviewMaxLength);

        builder.HasOne(l => l.User).WithMany().HasForeignKey(l => l.UserId).OnDelete(DeleteBehavior.Cascade);
        builder.HasOne(l => l.Title).WithMany().HasForeignKey(l => l.TitleId).OnDelete(DeleteBehavior.Restrict);

        // Profil: "istifadəçinin son qeydləri" sorğusu üçün
        builder.HasIndex(l => new { l.UserId, l.WatchedOn });
        // Film səhifəsi: "bu filmin rəyləri" sorğusu üçün
        builder.HasIndex(l => new { l.TitleId, l.CreatedAt });

        // Bazanın özü də reytinqi yoxlayır (ikinci qoruma xətti)
        builder.ToTable(t => t.HasCheckConstraint(
            "ck_log_entries_rating",
            "rating IS NULL OR (rating >= 0.5 AND rating <= 5 AND (rating * 2) = floor(rating * 2))"));
    }
}
