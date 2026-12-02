using System.Collections.Concurrent;
using Cinelog.Application.Abstractions;

namespace Cinelog.IntegrationTests.Fakes;

/// <summary>İnteqrasiya testlərində OMDb-nin yerinə: əvvəlcədən verilmiş reytinqləri qaytarır.</summary>
public sealed class FakeImdbRatingClient : IImdbRatingClient
{
    private readonly ConcurrentDictionary<string, ImdbRating> _ratings = new();

    public void Set(string imdbId, decimal rating, int votes) => _ratings[imdbId] = new ImdbRating(rating, votes);

    public Task<ImdbRating?> GetRatingAsync(string imdbId, CancellationToken ct) =>
        Task.FromResult(_ratings.GetValueOrDefault(imdbId));
}
