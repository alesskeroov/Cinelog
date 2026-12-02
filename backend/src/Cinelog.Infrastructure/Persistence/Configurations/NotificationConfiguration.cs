using Cinelog.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Cinelog.Infrastructure.Persistence.Configurations;

internal sealed class NotificationConfiguration : IEntityTypeConfiguration<Notification>
{
    public void Configure(EntityTypeBuilder<Notification> builder)
    {
        builder.HasOne(n => n.Recipient).WithMany().HasForeignKey(n => n.RecipientId).OnDelete(DeleteBehavior.Cascade);
        builder.HasOne(n => n.Actor).WithMany().HasForeignKey(n => n.ActorId).OnDelete(DeleteBehavior.Cascade);
        builder.HasOne<Conversation>().WithMany().HasForeignKey(n => n.ConversationId).OnDelete(DeleteBehavior.Cascade);

        // Spam qoruması: eyni hadisə üçün tək sətir. ConversationId null olanda da (izləmə) təkrar sayılsın deyə NULLS NOT DISTINCT
        builder.HasIndex(n => new { n.RecipientId, n.ActorId, n.Type, n.ConversationId })
            .IsUnique()
            .AreNullsDistinct(false);

        // "Mənim bildirişlərim, yenilər yuxarıda"
        builder.HasIndex(n => new { n.RecipientId, n.CreatedAt });

        builder.ToTable(t => t.HasCheckConstraint("ck_notifications_not_self", "recipient_id <> actor_id"));
    }
}
