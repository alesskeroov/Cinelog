using Cinelog.Domain.Common;

namespace Cinelog.Domain.Entities;

public sealed class Message : Entity
{
    public const int BodyMaxLength = 2000;
    /// <summary>Göndərildikdən sonra bu müddət ərzində mətn redaktə oluna bilər.</summary>
    public static readonly TimeSpan EditWindow = TimeSpan.FromMinutes(15);

    private Message() { } // EF Core üçün

    public Guid ConversationId { get; private set; }
    public Guid SenderId { get; private set; }
    /// <summary>Film mesajında boş ola bilər; silinmiş mesajda həmişə boşdur.</summary>
    public string Body { get; private set; } = null!;
    public DateTime SentAt { get; private set; }
    /// <summary>Silinmiş sorğuya yazılıb: yalnız göndərən görür.</summary>
    public bool IsHidden { get; private set; }

    /// <summary>Paylaşılan film (yoxdursa adi mətn mesajıdır).</summary>
    public Guid? TitleId { get; private set; }
    public Title? Title { get; private set; }
    public DateTime? EditedAt { get; private set; }
    /// <summary>"Hamı üçün sil": sətir qalır (limitə sayılır), məzmun silinir.</summary>
    public DateTime? DeletedAt { get; private set; }
    /// <summary>Qəbul edənin cihazına çatdı (o, onlayn idi və ya sonra qoşuldu) — ✓✓.</summary>
    public DateTime? DeliveredAt { get; private set; }

    public bool IsDeleted => DeletedAt != null;

    public static Message Create(Guid conversationId, Guid senderId, string? body, Guid? titleId, bool hidden, DateTime now) =>
        new()
        {
            ConversationId = conversationId, SenderId = senderId, TitleId = titleId,
            Body = NormalizeBody(body, hasFilm: titleId != null), IsHidden = hidden, SentAt = now
        };

    public void Edit(Guid userId, string body, DateTime now)
    {
        EnsureOwner(userId);
        if (IsDeleted) throw new DomainException("Silinmiş mesajı redaktə etmək olmaz.");
        if (now - SentAt > EditWindow)
            throw new DomainException($"Mesajı yalnız {EditWindow.TotalMinutes:0} dəqiqə ərzində redaktə etmək olar.");

        Body = NormalizeBody(body, hasFilm: TitleId != null);
        EditedAt = now;
    }

    /// <summary>Hamı üçün silir. Təkrar çağırış heç nə dəyişmir.</summary>
    public void Delete(Guid userId, DateTime now)
    {
        EnsureOwner(userId);
        if (IsDeleted) return;
        DeletedAt = now;
        Body = string.Empty;
        TitleId = null;
    }

    public void MarkDelivered(DateTime now) => DeliveredAt ??= now;

    private void EnsureOwner(Guid userId)
    {
        if (userId != SenderId) throw new DomainException("Yalnız öz mesajını dəyişmək olar.");
    }

    /// <summary>Film varsa 0–2000, yoxdursa 1–2000 simvol (kənar boşluqlar silinir).</summary>
    private static string NormalizeBody(string? body, bool hasFilm)
    {
        body = (body ?? string.Empty).Trim();
        if (body.Length > BodyMaxLength || (body.Length == 0 && !hasFilm))
            throw new DomainException($"Mesaj 1–{BodyMaxLength} simvol olmalıdır.");
        return body;
    }
}

/// <summary>İstifadəçi söhbəti nə vaxta qədər oxuyub (oxunmamışları saymaq üçün). Açar: (ConversationId, UserId).</summary>
public sealed class ConversationRead
{
    private ConversationRead() { }

    public Guid ConversationId { get; private set; }
    public Guid UserId { get; private set; }
    public DateTime LastReadAt { get; private set; }

    public static ConversationRead Create(Guid conversationId, Guid userId, DateTime now) =>
        new() { ConversationId = conversationId, UserId = userId, LastReadAt = now };

    public void MarkRead(DateTime now) => LastReadAt = now;
}
