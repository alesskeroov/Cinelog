using Cinelog.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Cinelog.Infrastructure.Persistence.Configurations;

internal sealed class TitleLikeConfiguration : IEntityTypeConfiguration<TitleLike>
{
    public void Configure(EntityTypeBuilder<TitleLike> builder)
    {
        // Bir istifadəçi eyni filmi yalnız bir dəfə bəyənə bilər
        builder.HasKey(l => new { l.UserId, l.TitleId });

        builder.HasOne(l => l.User).WithMany().HasForeignKey(l => l.UserId).OnDelete(DeleteBehavior.Cascade);
        builder.HasOne(l => l.Title).WithMany().HasForeignKey(l => l.TitleId).OnDelete(DeleteBehavior.Restrict);

        builder.HasIndex(l => l.TitleId);                      // "bu filmi neçə nəfər bəyənib?"
        builder.HasIndex(l => new { l.UserId, l.CreatedAt });  // profildəki "Bəyəndikləri" tabı
    }
}

internal sealed class ReviewLikeConfiguration : IEntityTypeConfiguration<ReviewLike>
{
    public void Configure(EntityTypeBuilder<ReviewLike> builder)
    {
        builder.HasKey(l => new { l.UserId, l.LogEntryId });

        builder.HasOne(l => l.User).WithMany().HasForeignKey(l => l.UserId).OnDelete(DeleteBehavior.Cascade);
        // Qeyd silinəndə onun bəyənmələri də gedir
        builder.HasOne(l => l.LogEntry).WithMany().HasForeignKey(l => l.LogEntryId).OnDelete(DeleteBehavior.Cascade);

        builder.HasIndex(l => l.LogEntryId);
    }
}

internal sealed class ListLikeConfiguration : IEntityTypeConfiguration<ListLike>
{
    public void Configure(EntityTypeBuilder<ListLike> builder)
    {
        builder.HasKey(l => new { l.UserId, l.ListId });

        builder.HasOne(l => l.User).WithMany().HasForeignKey(l => l.UserId).OnDelete(DeleteBehavior.Cascade);
        builder.HasOne(l => l.List).WithMany().HasForeignKey(l => l.ListId).OnDelete(DeleteBehavior.Cascade);

        builder.HasIndex(l => l.ListId);
    }
}
