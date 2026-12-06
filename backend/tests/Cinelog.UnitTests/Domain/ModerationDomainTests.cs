using Cinelog.Domain.Common;
using Cinelog.Domain.Entities;
using Cinelog.Domain.Enums;

namespace Cinelog.UnitTests.Domain;

public sealed class ModerationDomainTests
{
    private static readonly DateTime Now = new(2026, 12, 6, 12, 0, 0, DateTimeKind.Utc);
    private static readonly Guid Admin = Guid.NewGuid();

    private static User NewUser() => User.Create("aysel", "a@b.c", "hash", Now);

    [Fact]
    public void Temporary_ban_is_active_until_it_expires()
    {
        var user = NewUser();
        user.Ban(Admin, "spam", Now.AddDays(7), Now);

        Assert.True(user.IsBanned(Now));
        Assert.False(user.IsBanned(Now.AddDays(7)));
        Assert.Equal("spam", user.BanReason);
        Assert.Equal(Admin, user.BannedById);
        Assert.Equal(Now, user.BannedAt);
    }

    [Fact]
    public void Permanent_ban_never_expires()
    {
        var user = NewUser();
        user.Ban(Admin, "saxta hesab", null, Now);
        Assert.True(user.IsBanned(Now.AddYears(10)));
        Assert.Null(user.BannedUntil);
    }

    [Fact]
    public void New_user_is_not_banned() => Assert.False(NewUser().IsBanned(Now));

    [Theory]
    [InlineData("")]
    [InlineData("   ")]
    public void Ban_requires_reason(string reason)
        => Assert.Throws<DomainException>(() => NewUser().Ban(Admin, reason, null, Now));

    [Fact]
    public void Ban_reason_longer_than_500_throws()
        => Assert.Throws<DomainException>(() => NewUser().Ban(Admin, new string('x', User.BanReasonMaxLength + 1), null, Now));

    [Fact]
    public void Ban_until_in_the_past_throws()
        => Assert.Throws<DomainException>(() => NewUser().Ban(Admin, "spam", Now, Now));

    [Fact]
    public void Unban_clears_ban()
    {
        var user = NewUser();
        user.Ban(Admin, "spam", null, Now);
        user.Unban();

        Assert.False(user.IsBanned(Now));
        Assert.Null(user.BannedAt);
        Assert.Null(user.BannedUntil);
        Assert.Null(user.BanReason);
        Assert.Null(user.BannedById);
    }

    private static Report NewReport() => Report.Create(Guid.NewGuid(), Guid.NewGuid(), null, ReportReason.Spam, null, Now);

    [Fact]
    public void New_report_is_open() => Assert.Equal(ReportStatus.Open, NewReport().Status);

    [Fact]
    public void Close_report_sets_status_and_note()
    {
        var report = NewReport();
        report.Close(Admin, "ok", Now);

        Assert.Equal(ReportStatus.Closed, report.Status);
        Assert.Equal(Admin, report.ClosedById);
        Assert.Equal(Now, report.ClosedAt);
        Assert.Equal("ok", report.AdminNote);

        report.Close(Guid.NewGuid(), "x", Now.AddHours(1));
        Assert.Equal(Admin, report.ClosedById);
        Assert.Equal("ok", report.AdminNote);
        Assert.Equal(Now, report.ClosedAt);
    }

    [Fact]
    public void Close_note_longer_than_1000_throws()
        => Assert.Throws<DomainException>(() => NewReport().Close(Admin, new string('x', Report.AdminNoteMaxLength + 1), Now));

    [Fact]
    public void Evidence_only_from_conversation_between_reporter_and_reported()
    {
        Guid reporter = Guid.NewGuid(), reported = Guid.NewGuid(), stranger = Guid.NewGuid();
        var report = Report.Create(reporter, reported, Guid.NewGuid(), ReportReason.Harassment, null, Now);

        Assert.True(report.IsEvidenceConversation(Conversation.Start(reported, reporter, false, Now)));
        // Şikayətçi başqasının söhbət ID-sini göndərib: admin o yazışmanı görməməlidir
        Assert.False(report.IsEvidenceConversation(Conversation.Start(reported, stranger, false, Now)));
    }
}
