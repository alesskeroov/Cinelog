using Cinelog.Domain.Common;
using Cinelog.Domain.Entities;

namespace Cinelog.UnitTests.Domain;

public sealed class ProfileDomainTests
{
    private static readonly DateTime Now = new(2026, 12, 2, 12, 0, 0, DateTimeKind.Utc);

    [Fact]
    public void New_user_is_discoverable_and_can_hide()
    {
        var user = User.Create("aysel", "a@b.c", "hash", Now);
        Assert.True(user.IsDiscoverable);

        user.SetDiscoverable(false);
        Assert.False(user.IsDiscoverable);
    }

    [Theory]
    [InlineData(1)]
    [InlineData(4)]
    public void Favorite_position_1_to_4_is_valid(int position)
        => Assert.Equal(position, FavoriteTitle.Create(Guid.NewGuid(), Guid.NewGuid(), position, Now).Position);

    [Theory]
    [InlineData(0)]
    [InlineData(5)]
    public void Favorite_position_outside_1_to_4_throws(int position)
        => Assert.Throws<DomainException>(() => FavoriteTitle.Create(Guid.NewGuid(), Guid.NewGuid(), position, Now));
}

public sealed class ProfileEditDomainTests
{
    private static readonly DateTime Now = new(2026, 12, 2, 12, 0, 0, DateTimeKind.Utc);
    private static User NewUser() => User.Create("aysel", "a@b.c", "hash", Now);

    [Fact]
    public void Update_profile_sets_fields_and_adds_https_to_link()
    {
        var user = NewUser();
        user.UpdateProfile("  Aysel M.  ", "  Sci-fi sevirəm ", "instagram.com/aysel");
        Assert.Equal(("Aysel M.", "Sci-fi sevirəm", "https://instagram.com/aysel"), (user.DisplayName, user.Bio, user.Link));
    }

    [Fact]
    public void Empty_bio_and_link_become_null()
    {
        var user = NewUser();
        user.UpdateProfile("Aysel", " ", "");
        Assert.Equal((null, null), (user.Bio, user.Link));
    }

    [Theory]
    [InlineData("javascript:alert(1)")]
    [InlineData("ftp://site.az")]
    [InlineData("not a link")]
    public void Unsafe_or_invalid_link_throws(string link)
        => Assert.Throws<DomainException>(() => NewUser().UpdateProfile("Aysel", null, link));
}
