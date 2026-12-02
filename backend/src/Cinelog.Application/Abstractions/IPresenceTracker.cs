namespace Cinelog.Application.Abstractions;

/// <summary>
/// Kim onlayndır (hub-a qoşulu). Bir istifadəçinin bir neçə bağlantısı (tab) ola bilər,
/// ona görə qoşulmalar sayılır: yalnız 0→1 və 1→0 keçidləri "onlayn oldu/çıxdı" deməkdir.
/// </summary>
public interface IPresenceTracker
{
    /// <summary>Bağlantı açıldı. true: istifadəçi indi onlayn oldu (0→1).</summary>
    bool Connected(Guid userId);

    /// <summary>Bağlantı bağlandı. true: istifadəçi indi oflayn oldu (1→0).</summary>
    bool Disconnected(Guid userId);

    bool IsOnline(Guid userId);
}
