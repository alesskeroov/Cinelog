using Cinelog.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Cinelog.Infrastructure.Persistence.Configurations;

internal sealed class ConversationConfiguration : IEntityTypeConfiguration<Conversation>
{
    public void Configure(EntityTypeBuilder<Conversation> builder)
    {
        builder.HasKey(c => c.Id);
        builder.Property(c => c.Status).HasConversion<string>().HasMaxLength(20);
        builder.Ignore(c => c.RecipientId);

        builder.HasOne<User>().WithMany().HasForeignKey(c => c.UserLowId).OnDelete(DeleteBehavior.Cascade);
        builder.HasOne<User>().WithMany().HasForeignKey(c => c.UserHighId).OnDelete(DeleteBehavior.Cascade);

        // İki nəfər arasında yalnız bir söhbət ola bilər (eyni anda iki "ilk mesaj" gəlsə də)
        builder.HasIndex(c => new { c.UserLowId, c.UserHighId }).IsUnique();
        builder.HasIndex(c => new { c.UserHighId, c.LastMessageAt });
        builder.ToTable(t => t.HasCheckConstraint("ck_conversations_ordered", "user_low_id < user_high_id"));
    }
}

internal sealed class MessageConfiguration : IEntityTypeConfiguration<Message>
{
    public void Configure(EntityTypeBuilder<Message> builder)
    {
        builder.HasKey(m => m.Id);
        builder.Property(m => m.Body).HasMaxLength(Message.BodyMaxLength).IsRequired();
        builder.HasOne<Conversation>().WithMany().HasForeignKey(m => m.ConversationId).OnDelete(DeleteBehavior.Cascade);
        builder.HasOne<User>().WithMany().HasForeignKey(m => m.SenderId).OnDelete(DeleteBehavior.Cascade);
        // Film bazadan silinsə, mesaj qalır (kartsız)
        builder.HasOne(m => m.Title).WithMany().HasForeignKey(m => m.TitleId).OnDelete(DeleteBehavior.SetNull);
        builder.Ignore(m => m.IsDeleted);

        // Söhbətin tarixçəsi: yenidən köhnəyə; Id eyni anda göndərilənləri ayırır (səhifələmə kursoru)
        builder.HasIndex(m => new { m.ConversationId, m.SentAt, m.Id });
    }
}

internal sealed class ConversationReadConfiguration : IEntityTypeConfiguration<ConversationRead>
{
    public void Configure(EntityTypeBuilder<ConversationRead> builder)
    {
        builder.HasKey(r => new { r.ConversationId, r.UserId });
        builder.HasOne<Conversation>().WithMany().HasForeignKey(r => r.ConversationId).OnDelete(DeleteBehavior.Cascade);
        builder.HasOne<User>().WithMany().HasForeignKey(r => r.UserId).OnDelete(DeleteBehavior.Cascade);
    }
}

internal sealed class BlockConfiguration : IEntityTypeConfiguration<Block>
{
    public void Configure(EntityTypeBuilder<Block> builder)
    {
        builder.HasKey(b => new { b.BlockerId, b.BlockedId });
        builder.HasOne<User>().WithMany().HasForeignKey(b => b.BlockerId).OnDelete(DeleteBehavior.Cascade);
        builder.HasOne<User>().WithMany().HasForeignKey(b => b.BlockedId).OnDelete(DeleteBehavior.Cascade);
        builder.HasIndex(b => b.BlockedId);
        builder.ToTable(t => t.HasCheckConstraint("ck_blocks_not_self", "blocker_id <> blocked_id"));
    }
}

internal sealed class ReportConfiguration : IEntityTypeConfiguration<Report>
{
    public void Configure(EntityTypeBuilder<Report> builder)
    {
        builder.HasKey(r => r.Id);
        builder.Property(r => r.Reason).HasConversion<string>().HasMaxLength(20);
        builder.Property(r => r.Note).HasMaxLength(Report.NoteMaxLength);
        builder.Property(r => r.Status).HasConversion<string>().HasMaxLength(20);
        builder.Property(r => r.AdminNote).HasMaxLength(Report.AdminNoteMaxLength);
        builder.HasIndex(r => new { r.Status, r.CreatedAt });
        builder.HasOne<User>().WithMany().HasForeignKey(r => r.ReporterId).OnDelete(DeleteBehavior.Cascade);
        builder.HasOne<User>().WithMany().HasForeignKey(r => r.ReportedUserId).OnDelete(DeleteBehavior.Cascade);
        builder.HasOne<Conversation>().WithMany().HasForeignKey(r => r.ConversationId).OnDelete(DeleteBehavior.SetNull);
    }
}
