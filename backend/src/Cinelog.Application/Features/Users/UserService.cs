using Cinelog.Application.Abstractions;
using Cinelog.Application.Common;
using Cinelog.Application.Common.Exceptions;
using Cinelog.Application.Features.Conversations;
using Cinelog.Application.Features.Matching;
using Cinelog.Application.Features.Moderation;
using Cinelog.Application.Features.Notifications;
using Cinelog.Domain.Entities;
using Cinelog.Domain.Enums;
using FluentValidation;
using FluentValidation.Results;
using Microsoft.EntityFrameworkCore;

namespace Cinelog.Application.Features.Users;

public sealed class UserService(
    IAppDbContext db,
    IMatchingQueries matching,
    ICurrentUser currentUser,
    TimeProvider time,
    IValidator<SetFavoritesRequest> favoritesValidator,
    IValidator<ChangePasswordRequest> passwordValidator,
    IPasswordHasher passwordHasher,
    IAuthEmailSender emails,
    IFileStorage storage,
    NotificationService notifications,
    IChatNotifier notifier)
{
    private const int RatingsPageSize = 30;
    private const int SharedOnProfile = 12;
    private const int SharedAllLimit = 1000;
    private const string UserNotFound = "İstifadəçi tapılmadı.";
    private const int SearchMinLength = 2;
    private const int SearchMaxLength = 50;
    private const int SearchLimit = 20;
    private const int FollowPageSize = 30;
    private const int ReviewsPageSize = 20;
    private const int DiaryPageSize = 50;

    private DateTime Now => time.GetUtcNow().UtcDateTime;

    /// <summary>Baxanla istifadəçinin bütün ortaq filmləri (ikisinin də qiyməti ilə), ən çox bəyənilənlər yuxarıda.</summary>
    public async Task<IReadOnlyList<SharedTitleDto>> GetSharedTitlesAsync(string userName, CancellationToken ct)
    {
        var user = await FindUserAsync(userName, ct);
        var me = currentUser.RequiredId;
        if (me == user.Id) return [];
        if (await db.IsBlockedAsync(me, user.Id, ct)) throw new NotFoundException(UserNotFound);
        var shared = await matching.GetSharedTitlesAsync(me, [user.Id], SharedAllLimit, ct);
        return shared.Select(s => new SharedTitleDto(MatchService.ToTitleRef(s), s.MyRating, s.TheirRating)).ToList();
    }

    public async Task<ProfileDto> GetProfileAsync(string userName, CancellationToken ct)
    {
        var user = await FindUserAsync(userName, ct);
        var me = currentUser.Id;
        var isMe = me == user.Id;
        if (me is { } m && !isMe && await db.IsBlockedAsync(m, user.Id, ct))
            throw new NotFoundException(UserNotFound);   // blok: bir-birini heç yerdə görmürlər

        var ratedCount = await db.LogEntries
            .Where(l => l.UserId == user.Id && l.Rating != null)
            .Select(l => l.TitleId).Distinct().CountAsync(ct);
        var yearStart = new DateTime(Now.Year, 1, 1, 0, 0, 0, DateTimeKind.Utc);
        var thisYear = await db.LogEntries
            .Where(l => l.UserId == user.Id && l.Rating != null && l.CreatedAt >= yearStart)
            .Select(l => l.TitleId).Distinct().CountAsync(ct);
        var followers = await db.Follows.CountAsync(f => f.FolloweeId == user.Id, ct);
        // Sahibi gizli siyahılarını da sayır, başqaları yalnız açıqları
        var listCount = await db.UserLists.CountAsync(l => l.OwnerId == user.Id && (isMe || l.IsPublic), ct);
        var following = await db.Follows.CountAsync(f => f.FollowerId == user.Id, ct);
        var favorites = await db.FavoriteTitles.AsNoTracking()
            .Where(f => f.UserId == user.Id).OrderBy(f => f.Position)
            .Select(f => new TitleRefDto(f.Title.Id, f.Title.TmdbId, f.Title.MediaType, f.Title.Name, f.Title.PosterPath, f.Title.ReleaseYear))
            .ToListAsync(ct);

        bool? isFollowing = null, followsYou = null, canMessage = null;
        Guid? conversationId = null;
        ProfileMatchDto? match = null;
        if (me is { } viewer && !isMe)
        {
            isFollowing = await db.Follows.AnyAsync(f => f.FollowerId == viewer && f.FolloweeId == user.Id, ct);
            followsYou = await db.Follows.AnyAsync(f => f.FollowerId == user.Id && f.FolloweeId == viewer, ct);
            var pair = await matching.GetPairAsync(viewer, user.Id, ct);
            var shared = await matching.GetSharedTitlesAsync(viewer, [user.Id], SharedOnProfile, ct);
            match = new ProfileMatchDto(
                pair.SharedCount >= MatchingRules.MinSharedTitles ? pair.Percent : null,
                pair.SharedCount,
                shared.Select(s => new SharedTitleDto(MatchService.ToTitleRef(s), s.MyRating, s.TheirRating)).ToList());

            // "Mesaj yaz": mövcud söhbət (mənə görünən), qarşılıqlı izləmə və ya sorğu şərtləri
            var (low, high) = viewer.CompareTo(user.Id) < 0 ? (viewer, user.Id) : (user.Id, viewer);
            conversationId = await db.Conversations
                .Where(c => c.UserLowId == low && c.UserHighId == high)
                .Where(c => !(c.Status == ConversationStatus.Request && c.DeclinedAt != null && c.InitiatorId != viewer))
                .Select(c => (Guid?)c.Id).FirstOrDefaultAsync(ct);
            var viewerDiscoverable = await db.Users.Where(u => u.Id == viewer).Select(u => u.IsDiscoverable).FirstAsync(ct);
            canMessage = conversationId is not null
                || (isFollowing == true && followsYou == true)
                || (viewerDiscoverable && user.IsDiscoverable && pair.SharedCount >= MatchingRules.MinSharedTitles
                    && (pair.Percent ?? 0) >= ConversationService.MinRequestPercent);
        }

        var bannerPath = user.BannerTitleId is { } bannerId
            ? await db.Titles.Where(t => t.Id == bannerId).Select(t => t.BackdropPath).FirstOrDefaultAsync(ct)
            : null;
        var topGenres = (await PersonStats.LoadTopGenresAsync(db, [user.Id], ct)).GetValueOrDefault(user.Id) ?? [];
        var look = new ProfileLookDto(bannerPath, user.BannerTitleId, user.AccentColor, topGenres);

        return new ProfileDto(user.UserName, user.DisplayName, user.Bio, user.AvatarUrl, ratedCount, followers, following,
            favorites, isMe, isMe ? user.IsDiscoverable : null, isFollowing, match, followsYou, canMessage, conversationId,
            user.Link, thisYear, look,
            isMe ? user.Email : null, isMe ? user.Gender : null, listCount,
            isMe ? user.PendingEmail : null, isMe ? user.HasPassword : null);
    }

    /// <summary>
    /// Ad və ya istifadəçi adı ilə axtarış (böyük/kiçik hərf fərqi yoxdur).
    /// Özün, gizli ("Kəşfdə görün" söndürülüb) və bloklu istifadəçilər çıxmır. Tam uyğun ad birinci gəlir.
    /// </summary>
    public async Task<IReadOnlyList<UserSearchResultDto>> SearchAsync(string? query, CancellationToken ct)
    {
        var term = (query ?? string.Empty).Trim();
        if (term.Length is < SearchMinLength or > SearchMaxLength)
            throw new ValidationException([new ValidationFailure("q", $"Axtarış {SearchMinLength}–{SearchMaxLength} simvol olmalıdır.")]);

        var me = currentUser.RequiredId;
        var lower = term.ToLowerInvariant();
        var users = await db.Users.AsNoTracking()
            .Where(u => u.Id != me && u.IsDiscoverable)
            .Where(u => u.UserName.ToLower().Contains(lower) || u.DisplayName.ToLower().Contains(lower))
            .Where(u => !db.Blocks.Any(b => (b.BlockerId == me && b.BlockedId == u.Id) || (b.BlockerId == u.Id && b.BlockedId == me)))
            .OrderBy(u => u.UserName.ToLower() == lower ? 0 : u.UserName.ToLower().StartsWith(lower) ? 1 : 2)
            .ThenBy(u => u.UserName)
            .Take(SearchLimit)
            .Select(u => new { u.Id, Summary = new UserSummaryDto(u.UserName, u.DisplayName, u.AvatarUrl) })
            .ToListAsync(ct);

        var stats = await PersonStats.LoadAsync(db, users.Select(u => u.Id).ToList(), ct);
        var results = new List<UserSearchResultDto>(users.Count);
        foreach (var user in users)   // ən çox 20 nəfər: hər biri üçün kiçik bir SQL
        {
            var pair = await matching.GetPairAsync(me, user.Id, ct);
            var s = stats.GetValueOrDefault(user.Id);
            results.Add(new UserSearchResultDto(user.Summary,
                pair.SharedCount >= MatchingRules.MinSharedTitles ? pair.Percent : null, pair.SharedCount,
                s?.Bio, s?.RatedCount ?? 0, s?.Followers ?? 0, s?.Look, s?.Favorites));
        }
        return results;
    }

    /// <summary>
    /// Profildəki filmlər: hər başlıq üçün SON qeyd (yenidən baxışlar təkrarlanmır), seçilmiş sıralama ilə.
    /// Hər sıralamanın sonunda CreatedAt və Id var ki, bərabər dəyərlərdə səhifələr arasında sıra dəyişməsin.
    /// </summary>
    public async Task<PagedResult<RatedTitleDto>> GetRatingsAsync(string userName, int page, RatingsSort sort, CancellationToken ct)
    {
        page = Math.Max(1, page);
        var user = await FindUserAsync(userName, ct);
        if (currentUser.Id is { } me && me != user.Id && await db.IsBlockedAsync(me, user.Id, ct))
            throw new NotFoundException(UserNotFound);

        var latest = db.LogEntries.AsNoTracking()
            .Where(l => l.UserId == user.Id)
            .Where(l => !db.LogEntries.Any(x => x.UserId == l.UserId && x.TitleId == l.TitleId && x.CreatedAt > l.CreatedAt));

        // Qiymətsiz / ili bilinməyən filmlər həmişə sonda (null-lar ayrıca sıralanır)
        var ordered = sort switch
        {
            RatingsSort.Oldest => latest.OrderBy(l => l.CreatedAt).ThenBy(l => l.Id),
            RatingsSort.RatingHigh => latest.OrderBy(l => l.Rating == null).ThenByDescending(l => l.Rating)
                .ThenByDescending(l => l.CreatedAt).ThenBy(l => l.Id),
            RatingsSort.RatingLow => latest.OrderBy(l => l.Rating == null).ThenBy(l => l.Rating)
                .ThenByDescending(l => l.CreatedAt).ThenBy(l => l.Id),
            RatingsSort.ReleaseNewest => latest.OrderBy(l => l.Title.ReleaseYear == null).ThenByDescending(l => l.Title.ReleaseYear)
                .ThenByDescending(l => l.CreatedAt).ThenBy(l => l.Id),
            RatingsSort.ReleaseOldest => latest.OrderBy(l => l.Title.ReleaseYear == null).ThenBy(l => l.Title.ReleaseYear)
                .ThenByDescending(l => l.CreatedAt).ThenBy(l => l.Id),
            RatingsSort.Name => latest.OrderBy(l => l.Title.Name).ThenBy(l => l.Id),
            _ => latest.OrderByDescending(l => l.CreatedAt).ThenByDescending(l => l.Id),
        };

        var rows = await ordered
            .Skip((page - 1) * RatingsPageSize).Take(RatingsPageSize + 1)   // +1: növbəti səhifə varmı?
            .Select(l => new RatedTitleDto(
                new TitleRefDto(l.Title.Id, l.Title.TmdbId, l.Title.MediaType, l.Title.Name, l.Title.PosterPath, l.Title.ReleaseYear,
                    l.Title.BackdropPath),
                l.Rating, l.Review, l.ContainsSpoilers, l.CreatedAt,
                db.TitleLikes.Any(x => x.UserId == l.UserId && x.TitleId == l.TitleId)))
            .ToListAsync(ct);

        return new PagedResult<RatedTitleDto>(rows.Take(RatingsPageSize).ToList(), page, rows.Count > RatingsPageSize);
    }

    /// <summary>İzləyicilər (followers=true) və ya izlədikləri. Baxan şəxslə bloklu olanlar görünmür.</summary>
    public async Task<PagedResult<FollowUserDto>> GetFollowListAsync(string userName, bool followers, int page, CancellationToken ct)
    {
        page = Math.Max(1, page);
        var user = await FindVisibleUserAsync(userName, ct);
        var viewer = currentUser.Id;

        var ids = followers
            ? db.Follows.Where(f => f.FolloweeId == user.Id).OrderByDescending(f => f.CreatedAt).Select(f => f.FollowerId)
            : db.Follows.Where(f => f.FollowerId == user.Id).OrderByDescending(f => f.CreatedAt).Select(f => f.FolloweeId);

        var rows = await ids
            .Join(db.Users, id => id, u => u.Id, (id, u) => u)
            .Where(u => viewer == null || !db.Blocks.Any(b =>
                (b.BlockerId == viewer && b.BlockedId == u.Id) || (b.BlockerId == u.Id && b.BlockedId == viewer)))
            .Skip((page - 1) * FollowPageSize).Take(FollowPageSize + 1)
            .Select(u => new FollowUserDto(
                new UserSummaryDto(u.UserName, u.DisplayName, u.AvatarUrl), u.Bio,
                viewer == null || viewer == u.Id ? null : db.Follows.Any(f => f.FollowerId == viewer && f.FolloweeId == u.Id),
                db.LogEntries.Where(l => l.UserId == u.Id).Select(l => l.TitleId).Distinct().Count(),
                db.UserLists.Count(l => l.OwnerId == u.Id && l.IsPublic),
                db.TitleLikes.Count(x => x.UserId == u.Id),
                db.Follows.Count(f => f.FolloweeId == u.Id),
                db.Follows.Count(f => f.FollowerId == u.Id)))
            .ToListAsync(ct);

        return new PagedResult<FollowUserDto>(rows.Take(FollowPageSize).ToList(), page, rows.Count > FollowPageSize);
    }

    /// <summary>İstifadəçinin mətni olan rəyləri (yenidən köhnəyə).</summary>
    public async Task<PagedResult<UserReviewDto>> GetUserReviewsAsync(string userName, int page, CancellationToken ct)
    {
        page = Math.Max(1, page);
        var user = await FindVisibleUserAsync(userName, ct);
        var viewer = currentUser.Id;
        var rows = await db.LogEntries.AsNoTracking()
            .Where(l => l.UserId == user.Id && l.Review != null)
            .OrderByDescending(l => l.CreatedAt).ThenByDescending(l => l.Id)
            .Skip((page - 1) * ReviewsPageSize).Take(ReviewsPageSize + 1)
            .Select(l => new UserReviewDto(l.Id,
                new TitleRefDto(l.Title.Id, l.Title.TmdbId, l.Title.MediaType, l.Title.Name, l.Title.PosterPath, l.Title.ReleaseYear),
                l.Rating, l.Review!, l.ContainsSpoilers, l.CreatedAt,
                db.ReviewLikes.Count(x => x.LogEntryId == l.Id),
                viewer != null && db.ReviewLikes.Any(x => x.LogEntryId == l.Id && x.UserId == viewer)))
            .ToListAsync(ct);
        return new PagedResult<UserReviewDto>(rows.Take(ReviewsPageSize).ToList(), page, rows.Count > ReviewsPageSize);
    }

    /// <summary>Gündəlik: yalnız tarixli qeydlər, ən son izlənən yuxarıda (Letterboxd "Diary").</summary>
    public async Task<PagedResult<DiaryEntryDto>> GetDiaryAsync(string userName, int page, CancellationToken ct)
    {
        page = Math.Max(1, page);
        var user = await FindVisibleUserAsync(userName, ct);
        var rows = await db.LogEntries.AsNoTracking()
            .Where(l => l.UserId == user.Id && l.WatchedOn != null)
            .OrderByDescending(l => l.WatchedOn).ThenByDescending(l => l.CreatedAt).ThenByDescending(l => l.Id)
            .Skip((page - 1) * DiaryPageSize).Take(DiaryPageSize + 1)
            .Select(l => new DiaryEntryDto(l.Id,
                new TitleRefDto(l.Title.Id, l.Title.TmdbId, l.Title.MediaType, l.Title.Name, l.Title.PosterPath, l.Title.ReleaseYear),
                l.WatchedOn!.Value, l.Rating, l.IsRewatch, l.Review != null,
                db.TitleLikes.Any(x => x.UserId == l.UserId && x.TitleId == l.TitleId)))
            .ToListAsync(ct);
        return new PagedResult<DiaryEntryDto>(rows.Take(DiaryPageSize).ToList(), page, rows.Count > DiaryPageSize);
    }

    /// <summary>Profil statistikası (Letterboxd "Stats"). İstifadəçinin qeydləri yaddaşda hesablanır — bir nəfər üçün bu, bir neçə min sətirdir.</summary>
    public async Task<UserStatsDto> GetStatsAsync(string userName, CancellationToken ct)
    {
        var user = await FindVisibleUserAsync(userName, ct);
        var logs = await db.LogEntries.AsNoTracking()
            .Where(l => l.UserId == user.Id)
            .Select(l => new
            {
                l.TitleId, l.WatchedOn, l.CreatedAt, l.Rating, HasReview = l.Review != null, l.IsRewatch,
                l.Title.GenreIds, l.Title.MediaType, l.Title.IsAnime, l.Title.ReleaseYear,
            })
            .ToListAsync(ct);
        var likeCount = await db.TitleLikes.CountAsync(l => l.UserId == user.Id, ct);

        int WatchYear(DateOnly? watchedOn, DateTime createdAt) => watchedOn?.Year ?? createdAt.Year;

        // Hər başlıq bir dəfə: ən son qeydi (qiymət üçün də ən son qiymət sayılır, TitleStats-dakı kimi)
        var titles = logs.GroupBy(l => l.TitleId).Select(g => g.OrderByDescending(l => l.CreatedAt).First()).ToList();
        var latestRatings = logs.Where(l => l.Rating != null).GroupBy(l => l.TitleId)
            .Select(g => g.OrderByDescending(l => l.CreatedAt).First().Rating!.Value).ToList();

        var distribution = new int[10];
        foreach (var r in latestRatings) distribution[(int)(r * 2) - 1]++;

        var thisYear = Now.Year;
        static List<StatCountDto> Count(IEnumerable<int> keys) =>
            keys.GroupBy(k => k).Select(g => new StatCountDto(g.Key, g.Count())).ToList();

        return new UserStatsDto(
            TitleCount: titles.Count,
            LogCount: logs.Count,
            ReviewCount: logs.Count(l => l.HasReview),
            RewatchCount: logs.Count(l => l.IsRewatch),
            TitleLikeCount: likeCount,
            ThisYearCount: logs.Where(l => WatchYear(l.WatchedOn, l.CreatedAt) == thisYear).Select(l => l.TitleId).Distinct().Count(),
            AverageRating: latestRatings.Count == 0 ? null : Math.Round(latestRatings.Average(), 2),
            RatingDistribution: distribution,
            ByYear: Count(logs.Select(l => WatchYear(l.WatchedOn, l.CreatedAt))).OrderBy(x => x.Key).ToList(),
            ByDecade: Count(titles.Where(t => t.ReleaseYear != null).Select(t => t.ReleaseYear!.Value / 10 * 10)).OrderBy(x => x.Key).ToList(),
            TopGenres: Count(titles.SelectMany(t => t.GenreIds)).OrderByDescending(x => x.Count).ThenBy(x => x.Key).Take(10).ToList(),
            ByType: titles.GroupBy(t => t.IsAnime ? "Anime" : t.MediaType.ToString())
                .Select(g => new MediaTypeCountDto(g.Key, g.Count())).OrderByDescending(x => x.Count).ToList());
    }

    /// <summary>
    /// Linkdəki adın indiki forması: belə istifadəçi varsa — onun adı; yoxdursa, bu ad kiminsə köhnə adıdırsa — həmin
    /// adamın indiki adı (ən son dəyişiklik). Heç biri deyilsə — 404.
    /// </summary>
    public async Task<UserNameDto> ResolveUserNameAsync(string userName, CancellationToken ct)
    {
        var current = await db.Users.Where(u => u.UserName == userName).Select(u => u.UserName).FirstOrDefaultAsync(ct)
            ?? await db.UserNameChanges.Where(c => c.OldUserName == userName)
                .OrderByDescending(c => c.ChangedAt).Select(c => c.User.UserName).FirstOrDefaultAsync(ct)
            ?? throw new NotFoundException("İstifadəçi tapılmadı.");
        return new UserNameDto(current);
    }

    public async Task UpdateProfileAsync(UpdateProfileRequest request, CancellationToken ct)
    {
        var user = await db.Users.FirstAsync(u => u.Id == currentUser.RequiredId, ct);
        var newName = (request.UserName ?? string.Empty).Trim();
        // citext: böyük/kiçik hərf fərqi yoxdur — öz adının hərflərini dəyişmək olar, başqasının adını götürmək olmaz
        if (await db.Users.AnyAsync(u => u.UserName == newName && u.Id != user.Id, ct))
            throw new ConflictException("Bu istifadəçi adı artıq tutulub.");
        var oldName = user.UserName;
        user.UpdateProfile(newName, request.Bio, request.Link, request.Gender);   // səhv → DomainException → 400
        if (!string.Equals(oldName, user.UserName, StringComparison.OrdinalIgnoreCase))
        {
            // Köhnə link yeni ada yönləndirsin; öz köhnə adına qayıdırsa, həmin qeyd artıq lazım deyil
            db.UserNameChanges.Add(UserNameChange.Create(user.Id, oldName, Now));
            await db.UserNameChanges.Where(c => c.UserId == user.Id && c.OldUserName == user.UserName).ExecuteDeleteAsync(ct);
        }
        try { await db.SaveChangesAsync(ct); }
        catch (DbUpdateException)
        {
            // Eyni anda başqası bu adı götürdü (unikal indeks)
            throw new ConflictException("Bu istifadəçi adı artıq tutulub.");
        }
    }

    /// <summary>Parolu dəyişir (hazırkı parol düzgün olmalıdır). Digər cihazlardakı sessiyalar açıq qalır.</summary>
    public async Task ChangePasswordAsync(ChangePasswordRequest request, CancellationToken ct)
    {
        await passwordValidator.ValidateAndThrowAsync(request, ct);
        var user = await db.Users.FirstAsync(u => u.Id == currentUser.RequiredId, ct);
        if (!passwordHasher.Verify(user, request.CurrentPassword, out _))
            throw new ValidationException([new ValidationFailure("currentPassword", "Hazırkı parol səhvdir.")]);
        user.ChangePasswordHash(passwordHasher.Hash(user, request.NewPassword));
        await db.SaveChangesAsync(ct);
        await emails.SendPasswordChangedAsync(user, Now, ct);
    }

    public const long AvatarMaxBytes = 1024 * 1024;

    /// <summary>
    /// Profil şəkli. Brauzerin dediyi tipə yox, faylın ilk baytlarına baxırıq (JPEG/PNG/WebP) —
    /// şəkil adı altında başqa fayl yükləmək olmasın. Köhnə şəkil silinir.
    /// </summary>
    public async Task<AvatarDto> SetAvatarAsync(Stream content, long length, CancellationToken ct)
    {
        if (length is <= 0 or > AvatarMaxBytes)
            throw new ValidationException([new ValidationFailure("file", "Şəkil 1 MB-dan böyük ola bilməz.")]);

        using var buffer = new MemoryStream();
        await content.CopyToAsync(buffer, ct);
        var extension = DetectImage(buffer.GetBuffer().AsSpan(0, (int)buffer.Length))
            ?? throw new ValidationException([new ValidationFailure("file", "Yalnız JPG, PNG və ya WebP şəkil yükləmək olar.")]);

        var user = await db.Users.FirstAsync(u => u.Id == currentUser.RequiredId, ct);
        buffer.Position = 0;
        var url = await storage.SaveAsync(buffer, "avatars", extension, ct);
        var old = user.AvatarUrl;
        user.SetAvatar(url);
        await db.SaveChangesAsync(ct);
        await storage.DeleteAsync(old, ct);
        return new AvatarDto(url);
    }

    public async Task RemoveAvatarAsync(CancellationToken ct)
    {
        var user = await db.Users.FirstAsync(u => u.Id == currentUser.RequiredId, ct);
        var old = user.AvatarUrl;
        user.SetAvatar(null);
        await db.SaveChangesAsync(ct);
        await storage.DeleteAsync(old, ct);
    }

    private static string? DetectImage(ReadOnlySpan<byte> b)
    {
        if (b.Length >= 3 && b[0] == 0xFF && b[1] == 0xD8 && b[2] == 0xFF) return "jpg";
        if (b.Length >= 8 && b[..8].SequenceEqual((ReadOnlySpan<byte>)[0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A])) return "png";
        if (b.Length >= 12 && b[..4].SequenceEqual("RIFF"u8) && b[8..12].SequenceEqual("WEBP"u8)) return "webp";
        return null;
    }

    /// <summary>Profil mövcuddur və baxan şəxslə blok yoxdur.</summary>
    private async Task<User> FindVisibleUserAsync(string userName, CancellationToken ct)
    {
        var user = await FindUserAsync(userName, ct);
        if (currentUser.Id is { } me && me != user.Id && await db.IsBlockedAsync(me, user.Id, ct))
            throw new NotFoundException(UserNotFound);
        return user;
    }

    /// <summary>İzlə. Artıq izləyirsənsə, heç nə dəyişmir (təkrar klik xəta vermir).</summary>
    public async Task FollowAsync(string userName, CancellationToken ct)
    {
        var me = currentUser.RequiredId;
        var target = await FindUserAsync(userName, ct);
        if (await db.IsBlockedAsync(me, target.Id, ct)) throw new NotFoundException(UserNotFound);
        if (await db.Follows.AnyAsync(f => f.FollowerId == me && f.FolloweeId == target.Id, ct)) return;

        db.Follows.Add(Follow.Create(me, target.Id, Now));   // özünü izləmək → DomainException → 400
        await notifications.UpsertAsync(target.Id, me, NotificationType.NewFollower, null, ct);
        await db.SaveChangesAsync(ct);
        await notifier.CountsChangedAsync(target.Id, ct);
    }

    public async Task UnfollowAsync(string userName, CancellationToken ct)
    {
        var me = currentUser.RequiredId;
        var target = await FindUserAsync(userName, ct);
        await db.Follows.Where(f => f.FollowerId == me && f.FolloweeId == target.Id).ExecuteDeleteAsync(ct);
    }

    /// <summary>"Ən sevdiyim 4 film" siyahısını tam əvəz edir (sıra = göndərilən sıra).</summary>
    public async Task SetFavoritesAsync(SetFavoritesRequest request, CancellationToken ct)
    {
        await favoritesValidator.ValidateAndThrowAsync(request, ct);
        var me = currentUser.RequiredId;

        // Letterboxd kimi istənilən film seçilə bilər (qiymətləndirmək şərt deyil) — yalnız bazada olmalıdır
        var existing = await db.Titles.Where(t => request.TitleIds.Contains(t.Id)).CountAsync(ct);
        if (existing != request.TitleIds.Count)
            throw new ValidationException([new ValidationFailure("titleIds", "Film tapılmadı.")]);

        // Köhnələri dərhal silirik: eyni (user, position) açarı ilə yenisini əlavə etmək üçün
        await db.FavoriteTitles.Where(f => f.UserId == me).ExecuteDeleteAsync(ct);
        for (var i = 0; i < request.TitleIds.Count; i++)
            db.FavoriteTitles.Add(FavoriteTitle.Create(me, request.TitleIds[i], i + 1, Now));
        await db.SaveChangesAsync(ct);
    }

    public async Task UpdateSettingsAsync(UpdateSettingsRequest request, CancellationToken ct)
    {
        var me = currentUser.RequiredId;
        var user = await db.Users.FirstAsync(u => u.Id == me, ct);
        user.SetDiscoverable(request.IsDiscoverable);
        await db.SaveChangesAsync(ct);
    }

    /// <summary>
    /// Profil görünüşü. Banner yalnız istifadəçinin özünün qeyd etdiyi və geniş kadrı (backdrop) olan filmdən ola bilər:
    /// beləcə banner həm zövqü göstərir, həm də kənar/uyğunsuz şəkil seçmək mümkün olmur.
    /// </summary>
    public async Task UpdateAppearanceAsync(UpdateAppearanceRequest request, CancellationToken ct)
    {
        var me = currentUser.RequiredId;
        if (request.BannerTitleId is { } titleId)
        {
            var ok = await db.LogEntries.AnyAsync(l => l.UserId == me && l.TitleId == titleId && l.Title.BackdropPath != null, ct);
            if (!ok)
                throw new ValidationException([new ValidationFailure("bannerTitleId", "Banner üçün qeyd etdiyin və kadrı olan filmi seç.")]);
        }

        var user = await db.Users.FirstAsync(u => u.Id == me, ct);
        user.SetAppearance(request.BannerTitleId, request.AccentColor);
        await db.SaveChangesAsync(ct);
    }

    private async Task<User> FindUserAsync(string userName, CancellationToken ct) =>
        await db.Users.AsNoTracking().FirstOrDefaultAsync(u => u.UserName == userName, ct)
        ?? throw new NotFoundException(UserNotFound);
}
