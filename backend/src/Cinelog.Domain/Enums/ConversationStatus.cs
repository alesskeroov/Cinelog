namespace Cinelog.Domain.Enums;

public enum ConversationStatus
{
    /// <summary>Mesaj sorğusu: qəbul edən hələ cavab yazmayıb.</summary>
    Request = 1,
    /// <summary>Hər iki tərəf razıdır (cavab və ya qarşılıqlı izləmə): limit yoxdur.</summary>
    Active = 2
}

/// <summary>Mesaj göndərmə cəhdinin nəticəsi.</summary>
public enum SendOutcome
{
    /// <summary>Qarşı tərəf görəcək.</summary>
    Visible,
    /// <summary>Sorğu silinib: saxlanılır, amma qarşı tərəfə çatmır (göndərən bunu bilmir).</summary>
    Hidden,
    /// <summary>Cavabsız sorğuda 3 mesaj limiti dolub.</summary>
    LimitReached
}

public enum ReportReason
{
    Spam = 1,
    Harassment = 2,
    FakeProfile = 3,
    Other = 4
}

public enum ReportStatus
{
    Open = 1,
    Closed = 2
}
