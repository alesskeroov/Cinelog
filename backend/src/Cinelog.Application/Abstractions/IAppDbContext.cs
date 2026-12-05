using Cinelog.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace Cinelog.Application.Abstractions;

/// <summary>
/// Application qatının bazaya baxışı (müqavilə). Həyata keçirən: Infrastructure-dakı AppDbContext.
/// Servislər bu interfeysdən asılıdır, konkret PostgreSQL-dən yox.
/// </summary>
public interface IAppDbContext
{
    DbSet<User> Users { get; }
    DbSet<Title> Titles { get; }
    DbSet<LogEntry> LogEntries { get; }
    DbSet<WatchlistItem> WatchlistItems { get; }
    DbSet<Follow> Follows { get; }
    DbSet<Cinema> Cinemas { get; }
    DbSet<Showtime> Showtimes { get; }
    DbSet<RefreshToken> RefreshTokens { get; }
    DbSet<UserToken> UserTokens { get; }
    DbSet<FavoriteTitle> FavoriteTitles { get; }
    DbSet<Conversation> Conversations { get; }
    DbSet<Message> Messages { get; }
    DbSet<ConversationRead> ConversationReads { get; }
    DbSet<Block> Blocks { get; }
    DbSet<Report> Reports { get; }
    DbSet<UserList> UserLists { get; }
    DbSet<UserListItem> UserListItems { get; }
    DbSet<Notification> Notifications { get; }
    DbSet<TitleLike> TitleLikes { get; }
    DbSet<ReviewLike> ReviewLikes { get; }
    DbSet<ListLike> ListLikes { get; }
    DbSet<ReviewComment> ReviewComments { get; }
    DbSet<ListComment> ListComments { get; }
    DbSet<UserNameChange> UserNameChanges { get; }

    Task<int> SaveChangesAsync(CancellationToken cancellationToken = default);
}
