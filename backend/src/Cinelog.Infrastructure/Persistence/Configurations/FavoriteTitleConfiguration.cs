using Cinelog.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Cinelog.Infrastructure.Persistence.Configurations;

internal sealed class FavoriteTitleConfiguration : IEntityTypeConfiguration<FavoriteTitle>
{
    public void Configure(EntityTypeBuilder<FavoriteTitle> builder)
    {
        builder.HasKey(f => new { f.UserId, f.Position });

        builder.HasOne(f => f.User).WithMany().HasForeignKey(f => f.UserId).OnDelete(DeleteBehavior.Cascade);
        builder.HasOne(f => f.Title).WithMany().HasForeignKey(f => f.TitleId).OnDelete(DeleteBehavior.Restrict);

        // Eyni film bir istifadəçinin sevimlilərində iki dəfə ola bilməz
        builder.HasIndex(f => new { f.UserId, f.TitleId }).IsUnique();

        builder.ToTable(t => t.HasCheckConstraint("ck_favorite_titles_position", "position BETWEEN 1 AND 4"));
    }
}
