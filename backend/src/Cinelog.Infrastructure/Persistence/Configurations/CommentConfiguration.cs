using Cinelog.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Cinelog.Infrastructure.Persistence.Configurations;

internal sealed class ReviewCommentConfiguration : IEntityTypeConfiguration<ReviewComment>
{
    public void Configure(EntityTypeBuilder<ReviewComment> builder)
    {
        builder.Property(c => c.Body).HasMaxLength(CommentRules.BodyMaxLength);
        // Rəy və ya müəllif silinəndə şərhlər də gedir
        builder.HasOne(c => c.LogEntry).WithMany().HasForeignKey(c => c.LogEntryId).OnDelete(DeleteBehavior.Cascade);
        builder.HasOne(c => c.Author).WithMany().HasForeignKey(c => c.AuthorId).OnDelete(DeleteBehavior.Cascade);
        builder.HasIndex(c => new { c.LogEntryId, c.CreatedAt });   // rəyin şərhləri, köhnədən yeniyə
    }
}

internal sealed class ListCommentConfiguration : IEntityTypeConfiguration<ListComment>
{
    public void Configure(EntityTypeBuilder<ListComment> builder)
    {
        builder.Property(c => c.Body).HasMaxLength(CommentRules.BodyMaxLength);
        builder.HasOne(c => c.List).WithMany().HasForeignKey(c => c.ListId).OnDelete(DeleteBehavior.Cascade);
        builder.HasOne(c => c.Author).WithMany().HasForeignKey(c => c.AuthorId).OnDelete(DeleteBehavior.Cascade);
        builder.HasIndex(c => new { c.ListId, c.CreatedAt });
    }
}
