using Cinelog.Domain.Common;
using Cinelog.Domain.Entities;

namespace Cinelog.UnitTests.Domain;

public sealed class MessageTests
{
    private static readonly DateTime T = new(2026, 12, 2, 12, 0, 0, DateTimeKind.Utc);
    private readonly Guid _sender = Guid.NewGuid();
    private readonly Guid _other = Guid.NewGuid();
    private readonly Guid _title = Guid.NewGuid();

    private Message Text(string body = "Salam") => Message.Create(Guid.NewGuid(), _sender, body, null, false, T);
    private Message Film(string? body = null) => Message.Create(Guid.NewGuid(), _sender, body, _title, false, T);

    [Fact]
    public void Create_film_without_body_ok()
    {
        var m = Film("  ");
        Assert.Equal("", m.Body);
        Assert.Equal(_title, m.TitleId);
    }

    [Fact]
    public void Create_without_body_and_film_throws() =>
        Assert.Throws<DomainException>(() => Message.Create(Guid.NewGuid(), _sender, "  ", null, false, T));

    [Fact]
    public void Edit_within_window()
    {
        var m = Text();
        m.Edit(_sender, " Yeni ", T.AddMinutes(14));
        Assert.Equal("Yeni", m.Body);
        Assert.Equal(T.AddMinutes(14), m.EditedAt);
    }

    [Fact]
    public void Edit_after_window_throws() =>
        Assert.Throws<DomainException>(() => Text().Edit(_sender, "Yeni", T.AddMinutes(16)));

    [Fact]
    public void Edit_by_other_throws() =>
        Assert.Throws<DomainException>(() => Text().Edit(_other, "Yeni", T.AddMinutes(1)));

    [Fact]
    public void Edit_deleted_throws()
    {
        var m = Text();
        m.Delete(_sender, T.AddMinutes(1));
        Assert.Throws<DomainException>(() => m.Edit(_sender, "Yeni", T.AddMinutes(2)));
    }

    [Fact]
    public void Edit_film_message_to_empty_ok()
    {
        var m = Film("Bax");
        m.Edit(_sender, "", T.AddMinutes(1));
        Assert.Equal("", m.Body);
        Assert.Throws<DomainException>(() => Text().Edit(_sender, " ", T.AddMinutes(1)));
    }

    [Fact]
    public void Delete_clears_content()
    {
        var m = Film("Bax");
        m.Delete(_sender, T.AddMinutes(1));
        m.Delete(_sender, T.AddMinutes(5));   // təkrar silmə: səssiz
        Assert.True(m.IsDeleted);
        Assert.Equal("", m.Body);
        Assert.Null(m.TitleId);
        Assert.Equal(T.AddMinutes(1), m.DeletedAt);
    }

    [Fact]
    public void Delete_by_other_throws() =>
        Assert.Throws<DomainException>(() => Text().Delete(_other, T.AddMinutes(1)));

    [Fact]
    public void MarkDelivered_keeps_first()
    {
        var m = Text();
        m.MarkDelivered(T.AddMinutes(1));
        m.MarkDelivered(T.AddMinutes(2));
        Assert.Equal(T.AddMinutes(1), m.DeliveredAt);
    }
}
