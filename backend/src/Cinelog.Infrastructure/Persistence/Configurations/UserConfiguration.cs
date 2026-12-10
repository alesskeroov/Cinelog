using Cinelog.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Cinelog.Infrastructure.Persistence.Configurations;

internal sealed class UserConfiguration : IEntityTypeConfiguration<User>
{
    public void Configure(EntityTypeBuilder<User> builder)
    {
        builder.HasKey(u => u.Id);

        // citext = böyük/kiçik hərfə həssas olmayan mətn: "Ravan" və "ravan" eyni sayılır
        builder.Property(u => u.UserName).HasColumnType("citext").HasMaxLength(User.UserNameMaxLength).IsRequired();
        builder.Property(u => u.Email).HasColumnType("citext").HasMaxLength(User.EmailMaxLength).IsRequired();
        builder.Property(u => u.PendingEmail).HasColumnType("citext").HasMaxLength(User.EmailMaxLength);
        builder.Property(u => u.PasswordHash).IsRequired();
        builder.Property(u => u.DisplayName).HasMaxLength(User.DisplayNameMaxLength).IsRequired();
        builder.Property(u => u.Bio).HasMaxLength(User.BioMaxLength);
        builder.Property(u => u.AvatarUrl).HasMaxLength(500);
        builder.Property(u => u.Link).HasMaxLength(User.LinkMaxLength);
        builder.Property(u => u.Role).HasConversion<string>().HasMaxLength(20);
        builder.Property(u => u.BanReason).HasMaxLength(User.BanReasonMaxLength);
        builder.Property(u => u.Gender).HasConversion<string>().HasMaxLength(20);

        builder.Property(u => u.IsDiscoverable).HasDefaultValue(true);
        builder.Property(u => u.AccentColor).HasMaxLength(20);

        // Banner filmi silinərsə banner sadəcə boşalır
        builder.HasOne(u => u.BannerTitle).WithMany().HasForeignKey(u => u.BannerTitleId).OnDelete(DeleteBehavior.SetNull);

        builder.HasIndex(u => u.UserName).IsUnique();
        builder.HasIndex(u => u.Email).IsUnique();

        builder.Property(u => u.GoogleSubject).HasMaxLength(255);
        builder.HasIndex(u => u.GoogleSubject).IsUnique().HasFilter("google_subject IS NOT NULL");
    }
}
