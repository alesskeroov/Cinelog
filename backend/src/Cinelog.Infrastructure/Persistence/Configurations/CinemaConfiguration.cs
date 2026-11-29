using Cinelog.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Cinelog.Infrastructure.Persistence.Configurations;

internal sealed class CinemaConfiguration : IEntityTypeConfiguration<Cinema>
{
    public void Configure(EntityTypeBuilder<Cinema> builder)
    {
        builder.HasKey(c => c.Id);

        builder.Property(c => c.Name).HasMaxLength(Cinema.NameMaxLength).IsRequired();
        builder.Property(c => c.City).HasMaxLength(60).IsRequired();
        builder.Property(c => c.Address).HasMaxLength(Cinema.AddressMaxLength);
        builder.Property(c => c.WebsiteUrl).HasMaxLength(500);
    }
}
