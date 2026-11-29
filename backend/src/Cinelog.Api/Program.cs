using Cinelog.Application;
using Cinelog.Infrastructure;
using Cinelog.Infrastructure.Persistence;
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

builder.Services.AddControllers();
builder.Services.AddOpenApi();
builder.Services.AddProblemDetails();   // bütün xətalar vahid JSON formatında qayıdır
builder.Services.AddHealthChecks()
    .AddDbContextCheck<AppDbContext>("database");   // /health baza əlçatan deyilsə "Unhealthy" qaytarır

// Frontend (Next.js) başqa portda işləyir, ona icazə veririk
var allowedOrigins = builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>() ?? [];
builder.Services.AddCors(options => options.AddPolicy(FrontendCorsPolicy, policy => policy
    .WithOrigins(allowedOrigins)
    .AllowAnyHeader()
    .AllowAnyMethod()));

var app = builder.Build();

app.UseExceptionHandler();   // gözlənilməz xətaları ProblemDetails-ə çevirir
app.UseStatusCodePages();
app.UseSerilogRequestLogging();

if (app.Environment.IsDevelopment())
{
    await app.Services.ApplyMigrationsAsync();   // lokal bazanı avtomatik yeniləyir
    app.MapOpenApi();               // /openapi/v1.json
    app.MapScalarApiReference();    // /scalar/v1 — API-ni brauzerdə sınamaq üçün
}

app.UseCors(FrontendCorsPolicy);
app.UseAuthorization();

app.MapControllers();
app.MapHealthChecks("/health");

await app.RunAsync();
