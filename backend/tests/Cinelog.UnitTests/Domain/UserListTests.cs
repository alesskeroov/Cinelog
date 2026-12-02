using Cinelog.Domain.Common;
using Cinelog.Domain.Entities;

namespace Cinelog.UnitTests.Domain;

public sealed class UserListTests
{
    private static readonly DateTime Now = new(2026, 12, 2, 12, 0, 0, DateTimeKind.Utc);
    private static readonly Guid Owner = Guid.NewGuid();

    private static UserList NewList() => UserList.Create(Owner, "Top", null, true, Now);

    private static List<(Guid TitleId, string? Note)> Items(params Guid[] ids) => ids.Select(id => (id, (string?)null)).ToList();

    [Fact]
    public void Create_trims_name_and_nulls_blank_description()
    {
        var list = UserList.Create(Owner, "  Top  ", "   ", false, Now);

        Assert.Equal("Top", list.Name);
        Assert.Null(list.Description);
        Assert.False(list.IsPublic);
        Assert.Equal(1, list.Version);
        Assert.Empty(list.Items);
    }

    [Fact]
    public void Create_with_items_starts_at_version_1()
    {
        var list = UserList.Create(Owner, "Top", null, true, Now, Items(Guid.NewGuid(), Guid.NewGuid()));

        Assert.Equal(1, list.Version);
        Assert.Equal(2, list.Items.Count);
    }

    [Theory]
    [InlineData("")]
    [InlineData("   ")]
    public void Create_rejects_empty_name(string name)
        => Assert.Throws<DomainException>(() => UserList.Create(Owner, name, null, true, Now));

    [Fact]
    public void Create_rejects_too_long_name_and_description()
    {
        Assert.Throws<DomainException>(() => UserList.Create(Owner, new string('a', 101), null, true, Now));
        Assert.Throws<DomainException>(() => UserList.Create(Owner, "Top", new string('a', 1001), true, Now));
    }

    [Fact]
    public void ReplaceItems_sets_positions_in_order()
    {
        var (t1, t2, t3) = (Guid.NewGuid(), Guid.NewGuid(), Guid.NewGuid());
        var list = NewList();

        list.ReplaceItems(Items(t2, t1, t3), Now);

        var ordered = list.Items.OrderBy(i => i.Position).ToList();
        Assert.Equal([t2, t1, t3], ordered.Select(i => i.TitleId));
        Assert.Equal([1, 2, 3], ordered.Select(i => i.Position));
    }

    [Fact]
    public void ReplaceItems_keeps_AddedAt_for_existing_title()
    {
        var (t1, t2) = (Guid.NewGuid(), Guid.NewGuid());
        var list = NewList();
        list.ReplaceItems(Items(t1), Now);

        list.ReplaceItems(Items(t2, t1), Now.AddDays(1));

        Assert.Equal(Now, list.Items.Single(i => i.TitleId == t1).AddedAt);
        Assert.Equal(Now.AddDays(1), list.Items.Single(i => i.TitleId == t2).AddedAt);
    }

    [Fact]
    public void ReplaceItems_rejects_duplicates_and_over_250()
    {
        var t1 = Guid.NewGuid();
        var list = NewList();

        Assert.Throws<DomainException>(() => list.ReplaceItems(Items(t1, t1), Now));
        Assert.Throws<DomainException>(() => list.ReplaceItems(Items(Enumerable.Range(0, 251).Select(_ => Guid.NewGuid()).ToArray()), Now));
    }

    [Fact]
    public void ReplaceItems_rejects_note_over_500_and_nulls_blank()
    {
        var (t1, t2) = (Guid.NewGuid(), Guid.NewGuid());
        var list = NewList();

        Assert.Throws<DomainException>(() => list.ReplaceItems([(t1, new string('a', 501))], Now));

        list.ReplaceItems([(t1, "  "), (t2, " Əla ")], Now);
        Assert.Null(list.Items.Single(i => i.TitleId == t1).Note);
        Assert.Equal("Əla", list.Items.Single(i => i.TitleId == t2).Note);
    }

    [Fact]
    public void AddItem_appends_and_ignores_duplicate()
    {
        var (t1, t2) = (Guid.NewGuid(), Guid.NewGuid());
        var list = NewList();
        list.ReplaceItems(Items(t1), Now);
        var version = list.Version;

        Assert.True(list.AddItem(t2, Now));
        Assert.Equal(2, list.Items.Single(i => i.TitleId == t2).Position);
        Assert.Equal(version + 1, list.Version);

        Assert.False(list.AddItem(t1, Now));
        Assert.Equal(2, list.Items.Count);
        Assert.Equal(version + 1, list.Version);
    }

    [Fact]
    public void AddItem_rejects_251st()
    {
        var list = NewList();
        list.ReplaceItems(Items(Enumerable.Range(0, 250).Select(_ => Guid.NewGuid()).ToArray()), Now);

        Assert.Throws<DomainException>(() => list.AddItem(Guid.NewGuid(), Now));
    }

    [Fact]
    public void RemoveItem_compacts_positions()
    {
        var (t1, t2, t3) = (Guid.NewGuid(), Guid.NewGuid(), Guid.NewGuid());
        var list = NewList();
        list.ReplaceItems(Items(t1, t2, t3), Now);

        Assert.True(list.RemoveItem(t2, Now));
        Assert.Equal(2, list.Items.Single(i => i.TitleId == t3).Position);
        Assert.False(list.RemoveItem(t2, Now));
    }

    [Fact]
    public void Mutations_bump_version_and_UpdatedAt()
    {
        var list = NewList();

        list.Update("Yeni", "Açıqlama", false, Now.AddHours(1));
        Assert.Equal(2, list.Version);
        Assert.Equal(("Yeni", "Açıqlama", false), (list.Name, list.Description, list.IsPublic));

        list.ReplaceItems(Items(Guid.NewGuid()), Now.AddHours(2));
        Assert.Equal(3, list.Version);
        Assert.Equal(Now.AddHours(2), list.UpdatedAt);
    }
}
