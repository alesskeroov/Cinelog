using Cinelog.Domain.Common;
using Cinelog.Domain.Entities;

namespace Cinelog.UnitTests.Domain;

public sealed class LogEntryTests
{
    private static readonly DateTime Now = new(2026, 12, 1, 12, 0, 0, DateTimeKind.Utc);

    private static LogEntry Create(DateOnly? watchedOn, decimal? rating) =>
        LogEntry.Create(Guid.NewGuid(), Guid.NewGuid(), watchedOn, rating, review: null,
            containsSpoilers: false, isRewatch: false, Now);

    [Fact]
    public void Create_without_date_is_allowed()
        => Assert.Null(Create(watchedOn: null, rating: 4.5m).WatchedOn);

    [Fact]
    public void Create_with_future_date_throws()
        => Assert.Throws<DomainException>(() => Create(new DateOnly(2026, 12, 5), 4m));

    [Theory]
    [InlineData(0)]
    [InlineData(0.3)]
    [InlineData(5.5)]
    public void Invalid_rating_throws(double rating)
        => Assert.Throws<DomainException>(() => Create(null, (decimal)rating));

    [Theory]
    [InlineData(0.5)]
    [InlineData(5)]
    public void Boundary_ratings_are_valid(double rating)
        => Assert.Equal((decimal)rating, Create(null, (decimal)rating).Rating);
}
