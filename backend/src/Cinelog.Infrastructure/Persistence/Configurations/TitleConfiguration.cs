using Cinelog.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Cinelog.Infrastructure.Persistence.Configurations;

internal sealed class TitleConfiguration : IEntityTypeConfiguration<Title>
{
    public void Configure(EntityTypeBuilder<Title> builder)
    {
        builder.HasKey(t => t.Id);

        builder.Property(t => t.MediaType).HasConversion<string>().HasMaxLength(20);
        builder.Property(t => t.Name).HasMaxLength(Title.NameMaxLength).IsRequired();
        builder.Property(t => t.NameAz).HasMaxLength(Title.NameMaxLength);
        builder.Property(t => t.OriginalName).HasMaxLength(Title.NameMaxLength);
        builder.Property(t => t.Overview).HasMaxLength(Title.OverviewMaxLength);
        builder.Property(t => t.PosterPath).HasMaxLength(300);
        builder.Property(t => t.BackdropPath).HasMaxLength(300);
        builder.Property(t => t.OriginalLanguage).HasMaxLength(10);
        // int[] → PostgreSQL integer[]; köhnə sətirlər boş massiv alır
        builder.Property(t => t.GenreIds).HasDefaultValueSql("'{}'::integer[]");

        // Eyni TMDB başlığı bazada iki dəfə olmasın.
        // TMDB-də film və serialın Id-ləri ayrı-ayrıdır, ona görə açar (TmdbId, MediaType)-dir.
        builder.HasIndex(t => new { t.TmdbId, t.MediaType })
            .IsUnique()
            .HasFilter("tmdb_id IS NOT NULL");

        builder.HasIndex(t => t.IsAzerbaijani);
    }
}
