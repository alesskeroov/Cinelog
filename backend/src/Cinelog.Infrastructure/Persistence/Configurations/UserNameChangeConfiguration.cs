using Cinelog.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Cinelog.Infrastructure.Persistence.Configurations;

internal sealed class UserNameChangeConfiguration : IEntityTypeConfiguration<UserNameChange>
{
    public void Configure(EntityTypeBuilder<UserNameChange> builder)
    {
        // users.user_name kimi citext: köhnə ad böyük/kiçik hərfdən asılı olmadan tapılsın
        builder.Property(c => c.OldUserName).HasColumnType("citext").HasMaxLength(User.UserNameMaxLength);
        builder.HasOne(c => c.User).WithMany().HasForeignKey(c => c.UserId).OnDelete(DeleteBehavior.Cascade);
        builder.HasIndex(c => c.OldUserName);
    }
}
