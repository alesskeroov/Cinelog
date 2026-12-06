using System.Globalization;
using System.Text;
using System.Text.Json;
using System.Text.Json.Serialization;
using Cinelog.Api;
using Cinelog.Api.Hubs;
using Cinelog.Api.Infrastructure;
using Cinelog.Api.Services;
using Cinelog.Application;
using Cinelog.Application.Abstractions;
using Cinelog.Infrastructure;
using Cinelog.Infrastructure.Identity;
using Cinelog.Infrastructure.Persistence;
using Cinelog.Infrastructure.Storage;
using Microsoft.Extensions.FileProviders;
using Microsoft.Extensions.Options;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Localization;
using Microsoft.IdentityModel.JsonWebTokens;
using Microsoft.IdentityModel.Tokens;
using Scalar.AspNetCore;
using Serilog;

const string FrontendCorsPolicy = "Frontend";

var builder = WebApplication.CreateBuilder(args);

// Serilog: logları konsola yazır, səviyyələr appsettings.json-dan oxunur
builder.Host.UseSerilog((context, logger) => logger
    .ReadFrom.Configuration(context.Configuration)
    .WriteTo.Console());

// Qatların servisləri
builder.Services.AddApplication();
builder.Services.AddInfrastructure(builder.Configuration);
builder.Services.Configure<Cinelog.Application.Features.Auth.AuthOptions>(
    builder.Configuration.GetSection(Cinelog.Application.Features.Auth.AuthOptions.SectionName));
// Nisbi storage yolu Api layihəsinin qovluğuna görədir (dotnet run hansı qovluqdan işə salınmasından asılı olmasın)
builder.Services.PostConfigure<StorageOptions>(o =>
    o.Root = Path.IsPathRooted(o.Root) ? o.Root : Path.Combine(builder.Environment.ContentRootPath, o.Root));

builder.Services.AddHttpContextAccessor();
builder.Services.AddScoped<ICurrentUser, CurrentUser>();

// Köhnə başlıqların janrlarını bir dəfə doldurur. Testlərdə yox: orada baza host açıldıqdan SONRA yaradılır.
if (!builder.Environment.IsEnvironment("Testing"))
    builder.Services.AddHostedService<Cinelog.Api.Background.GenreBackfillService>();

// Real vaxt söhbət: SignalR. İstifadəçi JWT "sub" ilə tanınır; xəbərdarlıqları Application IChatNotifier ilə göndərir.
builder.Services.AddSignalR();
builder.Services.AddSingleton<Microsoft.AspNetCore.SignalR.IUserIdProvider, SubClaimUserIdProvider>();
builder.Services.AddSingleton<IChatNotifier, SignalRChatNotifier>();
builder.Services.AddSingleton<IPresenceTracker, Cinelog.Infrastructure.Realtime.InMemoryPresenceTracker>();

// JSON qaydaları: enum-lar sətir kimi ("Movie", 1 yox), rəqəmlər yalnız rəqəm kimi ("4.5" sətri qəbul olunmur).
// İki yerdə qurulur: controller-lər MVC parametrlərini, OpenAPI sxem generatoru isə HttpJsonOptions-ı oxuyur.
// Belə olmasa, frontend-in avtomatik tipləri real cavabdan fərqlənir (məs. mediaType: number).
static void ConfigureJson(JsonSerializerOptions o)
{
    o.Converters.Add(new JsonStringEnumConverter());
    o.NumberHandling = JsonNumberHandling.Strict;
}
builder.Services.AddControllers().AddJsonOptions(o => ConfigureJson(o.JsonSerializerOptions));
builder.Services.ConfigureHttpJsonOptions(o => ConfigureJson(o.SerializerOptions));
builder.Services.AddOpenApi();
builder.Services.AddProblemDetails();   // bütün xətalar vahid JSON formatında qayıdır
builder.Services.AddExceptionHandler<GlobalExceptionHandler>();
builder.Services.AddHealthChecks()
    .AddDbContextCheck<AppDbContext>("database");   // /health baza əlçatan deyilsə "Unhealthy" qaytarır
builder.Services.AddCinelogRateLimiting(builder.Configuration);

// JWT: hər sorğudakı "Authorization: Bearer <token>" başlığını yoxlayır
var jwt = builder.Configuration.GetSection(JwtOptions.SectionName).Get<JwtOptions>()
    ?? throw new InvalidOperationException("Jwt bölməsi tapılmadı.");
builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.MapInboundClaims = false;   // "sub" claim-i "sub" adı ilə qalsın
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidIssuer = jwt.Issuer,
            ValidAudience = jwt.Audience,
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwt.SigningKey ?? string.Empty)),
            ValidateIssuer = true,
            ValidateAudience = true,
            ValidateLifetime = true,
            ValidateIssuerSigningKey = true,
            ClockSkew = TimeSpan.FromSeconds(30),
            NameClaimType = JwtRegisteredClaimNames.UniqueName,
            RoleClaimType = System.Security.Claims.ClaimTypes.Role
        };
        // WebSocket başlıq göndərə bilmir: SignalR tokeni ?access_token= ilə ötürür (yalnız /hubs üçün qəbul edirik)
        options.Events = new JwtBearerEvents
        {
            OnMessageReceived = context =>
            {
                var token = context.Request.Query["access_token"];
                if (!string.IsNullOrEmpty(token) && context.HttpContext.Request.Path.StartsWithSegments("/hubs"))
                    context.Token = token;
                return Task.CompletedTask;
            }
        };
    });
builder.Services.AddAuthorization();

// Frontend (Next.js) başqa portda işləyir, ona icazə veririk.
// AllowCredentials — refresh token cookie-si göndərilə bilsin deyə.
var allowedOrigins = builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>() ?? [];
builder.Services.AddCors(options => options.AddPolicy(FrontendCorsPolicy, policy => policy
    .WithOrigins(allowedOrigins)
    .AllowAnyHeader()
    .AllowAnyMethod()
    .AllowCredentials()));

var app = builder.Build();

// Dil: frontend Accept-Language göndərir (az / en / ru). Yalnız UI dili dəyişir — xəta mesajları
// (MessageLocalizer) və TMDB məlumatı (ContentLanguage) ona görə seçilir. Rəqəm/tarix formatı (Culture)
// invariant qalır ki, query-dəki "7.5" kimi ədədlər hər dildə eyni oxunsun. Başqa dil gəlsə — az.
// Xəta idarəçisindən ƏVVƏL: istisna yuxarı qalxanda da dil (IRequestCultureFeature) məlum olsun.
app.UseRequestLocalization(new RequestLocalizationOptions
{
    DefaultRequestCulture = new RequestCulture(CultureInfo.InvariantCulture, new CultureInfo("az")),
    SupportedCultures = [CultureInfo.InvariantCulture],
    SupportedUICultures = [new CultureInfo("az"), new CultureInfo("en"), new CultureInfo("ru")],
});

// Sıra vacibdir: request logu xəta idarəçisindən ƏVVƏL gəlir ki,
// artıq çevrilmiş status kodunu (400/401/409) görsün, 500 yox.
app.UseSerilogRequestLogging();
app.UseExceptionHandler();   // xətaları GlobalExceptionHandler ProblemDetails-ə çevirir
app.UseStatusCodePages();


// Lokalda həmişə; serverdə (Render) Database:MigrateOnStartup=true olanda bazanı start zamanı yeniləyir
if (app.Environment.IsDevelopment() || app.Configuration.GetValue<bool>("Database:MigrateOnStartup"))
    await app.Services.ApplyMigrationsAsync();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();               // /openapi/v1.json
    app.MapScalarApiReference();    // /scalar/v1 — API-ni brauzerdə sınamaq üçün
}

// Frontend-in statik faylları (yalnız production image-də wwwroot var)
app.UseStaticFiles();

// Yüklənmiş şəkillər: /uploads/... (yalnız bu qovluq, kataloq siyahısı bağlıdır)
var storage = app.Services.GetRequiredService<IOptions<StorageOptions>>().Value;
Directory.CreateDirectory(storage.Root);
app.UseStaticFiles(new StaticFileOptions
{
    FileProvider = new PhysicalFileProvider(storage.Root),
    RequestPath = storage.PublicPath,
    OnPrepareResponse = ctx => ctx.Context.Response.Headers["X-Content-Type-Options"] = "nosniff",
});

// Cloudflare Worker proxy: bütün sorğular Cloudflare IP-sindən gəlir, IP-yə görə limitlər hamını bir yerə yığar.
// Worker real IP-ni X-Client-IP ilə ötürür; ona yalnız X-Proxy-Secret Proxy:SharedSecret ilə üst-üstə düşəndə inanırıq.
var proxySecret = app.Configuration["Proxy:SharedSecret"];
if (!string.IsNullOrEmpty(proxySecret))
{
    var expected = Encoding.UTF8.GetBytes(proxySecret);
    app.Use((context, next) =>
    {
        var headers = context.Request.Headers;
        if (System.Security.Cryptography.CryptographicOperations.FixedTimeEquals(
                Encoding.UTF8.GetBytes(headers["X-Proxy-Secret"].ToString()), expected) &&
            System.Net.IPAddress.TryParse(headers["X-Client-IP"].ToString(), out var clientIp))
        {
            context.Connection.RemoteIpAddress = clientIp;
        }
        headers.Remove("X-Proxy-Secret");
        return next(context);
    });
}

app.UseCors(FrontendCorsPolicy);
app.UseRateLimiter();
app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();
// CloseOnAuthenticationExpiration qəsdən qoşulmayıb: klient hub token-ini yeniləmir, hamının söhbəti 15 dəq sonra kəsilərdi.
// Banlanan şəxsin bağlantısını "sessionEnded" hadisəsi bağlayır.
app.MapHub<ChatHub>("/hubs/chat");
app.MapHealthChecks("/health");

// Production: frontend build-i (Dockerfile-da wwwroot-a kopyalanır) eyni ünvandan verilir.
// Eyni mənbə → refresh cookie (SameSite=Lax) və SignalR CORS-suz işləyir. Lokalda wwwroot yoxdur — Vite işləyir.
var spaIndex = Path.Combine(app.Environment.ContentRootPath, "wwwroot", "index.html");
if (File.Exists(spaIndex))
{
    app.MapFallback("{*path:nonfile}", async context =>
    {
        // Naməlum API ünvanları HTML yox, 404 qaytarsın
        if (context.Request.Path.StartsWithSegments("/api") || context.Request.Path.StartsWithSegments("/hubs"))
        {
            context.Response.StatusCode = StatusCodes.Status404NotFound;
            return;
        }
        context.Response.ContentType = "text/html; charset=utf-8";
        context.Response.Headers.CacheControl = "no-cache";
        await context.Response.SendFileAsync(spaIndex);
    });
}

await app.RunAsync();

public partial class Program;   // inteqrasiya testləri üçün (WebApplicationFactory)
