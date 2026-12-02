using System.Collections.Concurrent;
using Cinelog.Application.Abstractions;

namespace Cinelog.Infrastructure.Realtime;

/// <summary>
/// Yaddaşda saxlanılan onlayn siyahısı (tək server üçün kifayətdir; bir neçə server olanda Redis lazımdır).
/// Bir neçə tab eyni anda açılıb-bağlana bilər, ona görə sayğac kilid altında dəyişir.
/// </summary>
public sealed class InMemoryPresenceTracker : IPresenceTracker
{
    private readonly ConcurrentDictionary<Guid, int> _connections = new();
    private readonly Lock _gate = new();

    public bool Connected(Guid userId)
    {
        lock (_gate)
        {
            var count = _connections.AddOrUpdate(userId, 1, (_, c) => c + 1);
            return count == 1;
        }
    }

    public bool Disconnected(Guid userId)
    {
        lock (_gate)
        {
            if (!_connections.TryGetValue(userId, out var count)) return false;
            if (count > 1)
            {
                _connections[userId] = count - 1;
                return false;
            }
            _connections.TryRemove(userId, out _);
            return true;
        }
    }

    public bool IsOnline(Guid userId) => _connections.ContainsKey(userId);
}
