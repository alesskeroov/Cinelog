using Cinelog.Domain.Common;
using Cinelog.Domain.Entities;

namespace Cinelog.UnitTests.Domain;

public sealed class NotificationTests
{
    private static readonly DateTime T1 = new(2026, 12, 2, 12, 0, 0, DateTimeKind.Utc);
    private static readonly DateTime T2 = T1.AddHours(1);

    private static Notification New() =>
        Notification.Create(Guid.NewGuid(), Guid.NewGuid(), NotificationType.NewFollower, null, T1);

    [Fact]
    public void Create_rejects_self()
    {
        var id = Guid.NewGuid();
        Assert.Throws<DomainException>(() => Notification.Create(id, id, NotificationType.NewFollower, null, T1));
    }

    [Fact]
    public void New_notification_is_unread()
    {
        var n = New();
        Assert.Null(n.ReadAt);
        Assert.Equal(T1, n.CreatedAt);
    }

    [Fact]
    public void Renew_resets_read()
    {
        var n = New();
        n.MarkRead(T1);
        n.Renew(T2);
        Assert.Null(n.ReadAt);
        Assert.Equal(T2, n.CreatedAt);
    }

    [Fact]
    public void MarkRead_keeps_first_time()
    {
        var n = New();
        n.MarkRead(T1);
        n.MarkRead(T2);
        Assert.Equal(T1, n.ReadAt);
    }
}
