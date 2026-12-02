using Cinelog.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Cinelog.Infrastructure.Persistence.Configurations;

internal sealed class UserListConfiguration : IEntityTypeConfiguration<UserList>
{
    public void Configure(EntityTypeBuilder<UserList> builder)
    {
        builder.Property(l => l.Name).HasMaxLength(UserList.NameMaxLength).IsRequired();
        builder.Property(l => l.Description).HasMaxLength(UserList.DescriptionMaxLength);

        // Optimistic concurrency: UPDATE ... WHERE version = <oxunan dəyər>. Arada kimsə dəyişibsə, 0 sətir → DbUpdateConcurrencyException
        builder.Property(l => l.Version).IsConcurrencyToken();

        builder.HasOne(l => l.Owner).WithMany().HasForeignKey(l => l.OwnerId).OnDelete(DeleteBehavior.Cascade);

        builder.HasMany(l => l.Items).WithOne().HasForeignKey(i => i.ListId).OnDelete(DeleteBehavior.Cascade);
        builder.Navigation(l => l.Items).UsePropertyAccessMode(PropertyAccessMode.Field);   // _items sahəsi

        builder.HasIndex(l => new { l.IsPublic, l.CreatedAt });   // /lists: açıqlar, yenilər yuxarıda
        builder.HasIndex(l => new { l.OwnerId, l.UpdatedAt });    // profil tabı
    }
}

internal sealed class UserListItemConfiguration : IEntityTypeConfiguration<UserListItem>
{
    public void Configure(EntityTypeBuilder<UserListItem> builder)
    {
        builder.HasKey(i => new { i.ListId, i.TitleId });
        builder.Property(i => i.Note).HasMaxLength(UserList.NoteMaxLength);

        builder.HasOne(i => i.Title).WithMany().HasForeignKey(i => i.TitleId).OnDelete(DeleteBehavior.Restrict);

        // Unikal deyil: sıra dəyişərkən bir anlıq iki element eyni mövqedə ola bilər
        builder.HasIndex(i => new { i.ListId, i.Position });
    }
}
