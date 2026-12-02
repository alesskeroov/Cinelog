using Cinelog.Application.Common;

namespace Cinelog.Application.Features.Watchlist;

public sealed record WatchlistEntryDto(TitleRefDto Title, DateTime AddedAt);

public sealed record WatchlistStatusDto(bool InWatchlist);
