using Cinelog.Application.Abstractions;
using Cinelog.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace Cinelog.Infrastructure.Persistence;

public sealed class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options), IAppDbContext
{
    public DbSet<User> Users => Set<User>();
    public DbSet<Title> Titles => Set<Title>();
    public DbSet<LogEntry> LogEntries => Set<LogEntry>();
    public DbSet<WatchlistItem> WatchlistItems => Set<WatchlistItem>();
    public DbSet<Follow> Follows => Set<Follow>();
    public DbSet<Cinema> Cinemas => Set<Cinema>();
    public DbSet<Showtime> Showtimes => Set<Showtime>();
    public DbSet<RefreshToken> RefreshTokens => Set<RefreshToken>();
    public DbSet<UserToken> UserTokens => Set<UserToken>();
    public DbSet<FavoriteTitle> FavoriteTitles => Set<FavoriteTitle>();
    public DbSet<Conversation> Conversations => Set<Conversation>();
    public DbSet<Message> Messages => Set<Message>();
    public DbSet<ConversationRead> ConversationReads => Set<ConversationRead>();
    public DbSet<Block> Blocks => Set<Block>();
    public DbSet<Report> Reports => Set<Report>();
    public DbSet<UserList> UserLists => Set<UserList>();
    public DbSet<UserListItem> UserListItems => Set<UserListItem>();
    public DbSet<Notification> Notifications => Set<Notification>();
    public DbSet<TitleLike> TitleLikes => Set<TitleLike>();
    public DbSet<ReviewLike> ReviewLikes => Set<ReviewLike>();
    public DbSet<ListLike> ListLikes => Set<ListLike>();
    public DbSet<ReviewComment> ReviewComments => Set<ReviewComment>();
    public DbSet<ListComment> ListComments => Set<ListComment>();
    public DbSet<UserNameChange> UserNameChanges => Set<UserNameChange>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        // citext: böyük/kiçik hərfə həssas olmayan mətn tipi (istifadəçi adı və email üçün)
        modelBuilder.HasPostgresExtension("citext");

        // Configurations/ qovluğundakı bütün IEntityTypeConfiguration klasslarını tətbiq edir
        modelBuilder.ApplyConfigurationsFromAssembly(typeof(AppDbContext).Assembly);
    }
}
