using Cinelog.Domain.Common;
using Cinelog.Domain.Enums;

namespace Cinelog.Domain.Entities;

/// <summary>Blok: iki tərəf bir-birini heç yerdə görmür. Açar: (BlockerId, BlockedId).</summary>
public sealed class Block
{
    private Block() { }

    public Guid BlockerId { get; private set; }
    public Guid BlockedId { get; private set; }
    public DateTime CreatedAt { get; private set; }

    public static Block Create(Guid blockerId, Guid blockedId, DateTime now)
    {
        if (blockerId == blockedId) throw new DomainException("Özünü bloklamaq olmaz.");
        return new Block { BlockerId = blockerId, BlockedId = blockedId, CreatedAt = now };
    }
}

/// <summary>Şikayət: MVP-də yalnız saxlanılır (admin panel sonra).</summary>
public sealed class Report : Entity
{
    public const int NoteMaxLength = 1000;

    private Report() { }

    public Guid ReporterId { get; private set; }
    public Guid ReportedUserId { get; private set; }
    public Guid? ConversationId { get; private set; }
    public ReportReason Reason { get; private set; }
    public string? Note { get; private set; }
    public DateTime CreatedAt { get; private set; }

    public static Report Create(Guid reporterId, Guid reportedUserId, Guid? conversationId, ReportReason reason, string? note, DateTime now)
    {
        if (reporterId == reportedUserId) throw new DomainException("Özündən şikayət etmək olmaz.");
        note = string.IsNullOrWhiteSpace(note) ? null : note.Trim();
        if (note?.Length > NoteMaxLength) throw new DomainException($"Qeyd {NoteMaxLength} simvoldan uzun ola bilməz.");
        return new Report
        {
            ReporterId = reporterId, ReportedUserId = reportedUserId, ConversationId = conversationId,
            Reason = reason, Note = note, CreatedAt = now
        };
    }
}
