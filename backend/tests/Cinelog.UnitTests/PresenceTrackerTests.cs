using Cinelog.Infrastructure.Realtime;

namespace Cinelog.UnitTests;

public sealed class PresenceTrackerTests
{
    [Fact]
    public void Presence_counts_connections()
    {
        var tracker = new InMemoryPresenceTracker();
        var u = Guid.NewGuid();

        Assert.True(tracker.Connected(u));      // 0 → 1: onlayn oldu
        Assert.False(tracker.Connected(u));     // ikinci tab
        Assert.False(tracker.Disconnected(u));  // bir tab bağlandı, hələ onlayndır
        Assert.True(tracker.IsOnline(u));
        Assert.True(tracker.Disconnected(u));   // 1 → 0: oflayn
        Assert.False(tracker.IsOnline(u));
    }

    [Fact]
    public void Unknown_disconnect_is_ignored()
    {
        var tracker = new InMemoryPresenceTracker();
        Assert.False(tracker.Disconnected(Guid.NewGuid()));
    }
}
