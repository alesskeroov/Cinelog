using Cinelog.Application.Features.Admin;
using Cinelog.Application.Features.Notifications;
using Cinelog.Application.Features.Watchlist;
using Cinelog.Application.Features.Likes;
using Cinelog.Application.Features.Reviews;
using Cinelog.Application.Features.Comments;
using Cinelog.Application.Features.Lists;
using Cinelog.Application.Features.Auth;
using Cinelog.Application.Features.Conversations;
using Cinelog.Application.Features.Feed;
using Cinelog.Application.Features.Moderation;
using Cinelog.Application.Features.Logs;
using Cinelog.Application.Features.Matching;
using Cinelog.Application.Features.Titles;
using Cinelog.Application.Features.Tonight;
using Cinelog.Application.Features.Users;
using FluentValidation;
using Microsoft.Extensions.DependencyInjection;

namespace Cinelog.Application;

public static class DependencyInjection
{
    /// <summary>Application qatının servislərini və validatorlarını qeydiyyatdan keçirir.</summary>
    public static IServiceCollection AddApplication(this IServiceCollection services)
    {
        // Bu layihədəki bütün AbstractValidator<T> klasslarını avtomatik tapır
        services.AddValidatorsFromAssembly(typeof(DependencyInjection).Assembly, includeInternalTypes: true);

        services.AddScoped<AuthService>();
        services.AddScoped<TitleService>();
        services.AddScoped<LogService>();
        services.AddScoped<MatchService>();
        services.AddScoped<UserService>();
        services.AddScoped<ConversationService>();
        services.AddScoped<ChatPresenceService>();
        services.AddScoped<ModerationService>();
        services.AddScoped<AdminService>();
        services.AddScoped<FeedService>();
        services.AddScoped<ListService>();
        services.AddScoped<WatchlistService>();
        services.AddScoped<LikeService>();
        services.AddScoped<ReviewService>();
        services.AddScoped<CommentService>();
        services.AddScoped<NotificationService>();
        services.AddScoped<TonightService>();

        services.AddMemoryCache();   // TMDB nəticələri üçün (tək server; çox server olanda Redis)

        return services;
    }
}
