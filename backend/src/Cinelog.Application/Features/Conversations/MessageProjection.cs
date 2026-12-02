using Cinelog.Application.Abstractions;
using Cinelog.Domain.Entities;
using Cinelog.Domain.Enums;

namespace Cinelog.Application.Features.Conversations;

/// <summary>
/// Mesajın bazadan oxunan forması → MessageDto. Bir yerdə saxlanılır ki, siyahı, göndərmə,
/// redaktə və real vaxt hadisələri eyni DTO-nu qaytarsın.
/// </summary>
internal static class MessageProjection
{
    internal sealed record Row(
        Guid Id, Guid ConversationId, Guid SenderId, string SenderUserName, string Body, DateTime SentAt,
        DateTime? EditedAt, DateTime? DeletedAt, DateTime? DeliveredAt, bool IsHidden, MessageTitleDto? Title);

    /// <summary>SQL-ə çevrilən proyeksiya: göndərənin adı və filmin göndərənin indiki qiyməti ilə.</summary>
    public static IQueryable<Row> Rows(IAppDbContext db, IQueryable<Message> messages) =>
        messages.Select(m => new Row(
            m.Id, m.ConversationId, m.SenderId,
            db.Users.Where(u => u.Id == m.SenderId).Select(u => u.UserName).First(),
            m.Body, m.SentAt, m.EditedAt, m.DeletedAt, m.DeliveredAt, m.IsHidden,
            m.TitleId == null ? null : new MessageTitleDto(
                m.Title!.Id, m.Title.Name, m.Title.ReleaseYear, m.Title.PosterPath, m.Title.BackdropPath, m.Title.MediaType,
                db.LogEntries.Where(l => l.UserId == m.SenderId && l.TitleId == m.TitleId && l.Rating != null)
                    .OrderByDescending(l => l.CreatedAt).Select(l => l.Rating).FirstOrDefault())));

    /// <param name="viewer">Kim baxır (IsMine və status üçün).</param>
    /// <param name="showReceipts">Söhbət aktivdirsə true; sorğuda göndərən yalnız "sent" görür.</param>
    /// <param name="otherLastReadAt">Qarşı tərəfin söhbəti oxuduğu son an ("görüldü").</param>
    public static MessageDto ToDto(Row r, Guid viewer, bool showReceipts, DateTime? otherLastReadAt)
    {
        var isMine = r.SenderId == viewer;
        return new MessageDto(
            r.Id, r.ConversationId, r.SenderUserName,
            r.DeletedAt is null ? r.Body : string.Empty,
            r.SentAt, isMine, r.EditedAt, r.DeletedAt is not null,
            isMine ? Status(r, showReceipts, otherLastReadAt) : null,
            r.DeletedAt is null ? r.Title : null);
    }

    private static string Status(Row r, bool showReceipts, DateTime? otherLastReadAt) =>
        !showReceipts ? "sent"
        : otherLastReadAt >= r.SentAt ? "seen"
        : r.DeliveredAt is not null ? "delivered"
        : "sent";

    public static bool ShowReceipts(Conversation c) => c.Status == ConversationStatus.Active;
}
