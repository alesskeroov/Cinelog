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

/// <summary>Şikayət: admin paneldə baxılır və bağlanır.</summary>
public sealed class Report : Entity
{
    public const int NoteMaxLength = 1000;
    public const int AdminNoteMaxLength = 1000;

    private Report() { }

    public Guid ReporterId { get; private set; }
    public Guid ReportedUserId { get; private set; }
    public Guid? ConversationId { get; private set; }
    public ReportReason Reason { get; private set; }
    public string? Note { get; private set; }
    public DateTime CreatedAt { get; private set; }
    public ReportStatus Status { get; private set; } = ReportStatus.Open;
    public DateTime? ClosedAt { get; private set; }
    public Guid? ClosedById { get; private set; }
    public string? AdminNote { get; private set; }

    /// <summary>
    /// Sübut yalnız şikayətçi ilə şikayət olunanın öz söhbətindən götürülür: şikayətçi başqasının
    /// söhbət ID-sini göndərsə, admin o yazışmanı görməməlidir.
    /// </summary>
    public bool IsEvidenceConversation(Conversation conversation) =>
        conversation.Involves(ReporterId) && conversation.Involves(ReportedUserId);

    /// <summary>Admin şikayəti bağlayır. Artıq bağlıdırsa heç nə dəyişmir.</summary>
    public void Close(Guid adminId, string? note, DateTime now)
    {
        if (Status == ReportStatus.Closed) return;
        note = string.IsNullOrWhiteSpace(note) ? null : note.Trim();
        if (note?.Length > AdminNoteMaxLength) throw new DomainException($"Qeyd {AdminNoteMaxLength} simvoldan uzun ola bilməz.");
        Status = ReportStatus.Closed;
        ClosedAt = now;
        ClosedById = adminId;
        AdminNote = note;
    }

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
