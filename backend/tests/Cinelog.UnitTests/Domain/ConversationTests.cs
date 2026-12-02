using Cinelog.Domain.Common;
using Cinelog.Domain.Entities;
using Cinelog.Domain.Enums;

namespace Cinelog.UnitTests.Domain;

public sealed class ConversationTests
{
    private static readonly DateTime Now = new(2026, 12, 2, 12, 0, 0, DateTimeKind.Utc);
    private readonly Guid _a = Guid.NewGuid();   // göndərən (initiator)
    private readonly Guid _b = Guid.NewGuid();   // qəbul edən

    private Conversation Request() => Conversation.Start(_a, _b, mutualFollow: false, Now);

    [Fact]
    public void Mutual_follow_starts_active()
        => Assert.Equal(ConversationStatus.Active, Conversation.Start(_a, _b, mutualFollow: true, Now).Status);

    [Fact]
    public void Pair_is_ordered_so_it_is_unique()
    {
        var c1 = Conversation.Start(_a, _b, false, Now);
        var c2 = Conversation.Start(_b, _a, false, Now);
        Assert.Equal((c1.UserLowId, c1.UserHighId), (c2.UserLowId, c2.UserHighId));
    }

    [Theory]
    [InlineData(0)]
    [InlineData(2)]
    public void Initiator_can_send_up_to_three_in_request(int alreadySent)
        => Assert.Equal(SendOutcome.Visible, Request().Send(_a, alreadySent, mutualFollow: false, Now));

    [Fact]
    public void Fourth_request_message_is_rejected()
        => Assert.Equal(SendOutcome.LimitReached, Request().Send(_a, 3, mutualFollow: false, Now));

    [Fact]
    public void Recipient_reply_activates()
    {
        var c = Request();
        Assert.Equal(SendOutcome.Visible, c.Send(_b, 3, mutualFollow: false, Now));
        Assert.Equal(ConversationStatus.Active, c.Status);
        Assert.Equal(SendOutcome.Visible, c.Send(_a, 10, mutualFollow: false, Now));   // limit yoxdur
    }

    [Fact]
    public void Mutual_follow_during_request_activates()
    {
        var c = Request();
        Assert.Equal(SendOutcome.Visible, c.Send(_a, 3, mutualFollow: true, Now));
        Assert.Equal(ConversationStatus.Active, c.Status);
    }

    [Fact]
    public void Declined_request_hides_initiator_messages()
    {
        var c = Request();
        c.Decline(_b, Now);
        Assert.Equal(SendOutcome.Hidden, c.Send(_a, 1, mutualFollow: false, Now));
        Assert.Equal(SendOutcome.LimitReached, c.Send(_a, 3, mutualFollow: false, Now));
    }

    [Fact]
    public void Only_recipient_can_decline_a_request()
    {
        Assert.Throws<DomainException>(() => Request().Decline(_a, Now));
        var active = Conversation.Start(_a, _b, true, Now);
        Assert.Throws<DomainException>(() => active.Decline(_b, Now));
    }

    [Fact]
    public void Recipient_writing_after_decline_reopens()
    {
        var c = Request();
        c.Decline(_b, Now);
        Assert.Equal(SendOutcome.Visible, c.Send(_b, 0, false, Now));
        Assert.Equal((ConversationStatus.Active, (DateTime?)null), (c.Status, c.DeclinedAt));
    }

    [Fact]
    public void Outsider_cannot_send()
        => Assert.Throws<DomainException>(() => Request().Send(Guid.NewGuid(), 0, false, Now));

    [Theory]
    [InlineData("")]
    [InlineData("   ")]
    public void Empty_message_throws(string body)
        => Assert.Throws<DomainException>(() => Message.Create(Guid.NewGuid(), _a, body, null, false, Now));

    [Fact]
    public void Message_is_trimmed_and_limited()
    {
        Assert.Equal("Salam", Message.Create(Guid.NewGuid(), _a, "  Salam  ", null, false, Now).Body);
        Assert.Throws<DomainException>(() => Message.Create(Guid.NewGuid(), _a, new string('x', 2001), null, false, Now));
    }

    [Fact]
    public void Cannot_block_self()
        => Assert.Throws<DomainException>(() => Block.Create(_a, _a, Now));
}
