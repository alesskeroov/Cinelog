# Cinelog

Filmləri və serialları qeyd etmək, qiymətləndirmək və dostlarla paylaşmaq üçün sosial film gündəliyi.

**Canlı versiya:** https://cinelogapp.pages.dev

---

## İmkanlar

- **Film gündəliyi** — izlədiyin filmi tarix, ulduz reytinqi və rəylə qeyd et (tarixsiz qeyd də olur)
- **Axtarış və kəşf** — TMDB üzərindən axtarış, janr/il/reytinq süzgəcləri və sıralama; IMDb reytinqi (OMDb)
- **Siyahılar və watchlist** — öz film siyahılarını yarat, "sonra izləyəcəm" siyahısı
- **Bəyənmələr, izləmə və lent** — istifadəçiləri izlə, onların qeydlərini lentdə gör
- **Mesajlaşma** — SignalR ilə real vaxt söhbət
- **Bildirişlər** — bəyənmə, izləmə və mesajlar üçün canlı bildirişlər
- **"Bu gün nə izləyim?"** — watchlist-dən təsadüfi film seçən çarx
- **Profil** — banner, rəng, sevimli janrlar və statistika
- **Hesab** — e-poçt təsdiqi, şifrə bərpası, "məni xatırla", Google ilə giriş
- **Admin panel** — şikayətlər və bloklama
- **3 dil** — Azərbaycan, İngilis, Rus
- **PWA** — telefona quraşdırıla bilər, oflayn app shell

## Texnologiyalar

| Backend | Frontend |
|---|---|
| .NET 10, ASP.NET Core Web API | React 19, TypeScript, Vite |
| EF Core 10 + PostgreSQL 17 | React Router, TanStack Query |
| ASP.NET Identity + JWT (refresh token) | Tailwind CSS + shadcn/ui |
| SignalR | React Hook Form + Zod |
| FluentValidation, Serilog, Scalar (OpenAPI) | react-i18next |
| xUnit + Testcontainers | Vitest + Testing Library + MSW |

**Hostinq:** Render (API, Docker), Neon (PostgreSQL), Cloudflare Pages (frontend), Brevo (e-poçt).

## Arxitektura

Backend sadə Clean Architecture (qatlı monolit) üzərində qurulub — asılılıq yalnız içəriyə gedir:

```
Api  ──►  Application  ──►  Domain
 │              ▲
 └──►  Infrastructure
```

| Layihə | Vəzifəsi |
|---|---|
| `Cinelog.Domain` | Varlıqlar (User, Title, LogEntry...) |
| `Cinelog.Application` | İş məntiqi və interfeyslər |
| `Cinelog.Infrastructure` | EF Core, TMDB/OMDb klientləri, JWT, e-poçt |
| `Cinelog.Api` | Controller-lər, SignalR hub-ları |

```
Cinelog/
├── backend/
│   ├── src/        # Api, Application, Domain, Infrastructure
│   └── tests/      # UnitTests, IntegrationTests
├── frontend/       # React SPA + Cloudflare Pages functions
├── Dockerfile      # API + frontend bir image-də (Render)
└── docker-compose.yml  # lokal PostgreSQL
```

## Lokal işə salmaq

### Tələblər

- [.NET 10 SDK](https://dotnet.microsoft.com/download)
- [Node.js 22+](https://nodejs.org) və [pnpm](https://pnpm.io)
- [Docker](https://www.docker.com) (PostgreSQL və inteqrasiya testləri üçün)
- [TMDB API](https://www.themoviedb.org/settings/api) oxuma tokeni

### 1. Bazanı başlat

```bash
docker compose up -d
```

### 2. Backend

Gizli açarlar `user-secrets` ilə saxlanılır:

```bash
cd backend/src/Cinelog.Api
dotnet user-secrets set "ConnectionStrings:Database" "Host=localhost;Port=5432;Database=cinelog;Username=cinelog;Password=cinelog_dev_password"
dotnet user-secrets set "Jwt:SigningKey" "<ən azı 32 simvol>"
dotnet user-secrets set "Tmdb:ApiReadToken" "<TMDB tokeni>"

# İstəyə bağlı
dotnet user-secrets set "Omdb:ApiKey" "<OMDb açarı>"        # IMDb reytinqi
dotnet user-secrets set "Google:ClientId" "<Google client id>"  # Google ilə giriş
dotnet user-secrets set "Auth:AdminEmails" "sen@example.com"    # admin panel

dotnet run
```

API `http://localhost:5080` ünvanında açılır. Development rejimində miqrasiyalar avtomatik tətbiq olunur. API sənədləri: `http://localhost:5080/scalar/v1`.

### 3. Frontend

```bash
cd frontend
pnpm install
pnpm dev
```

Tətbiq `http://localhost:5173` ünvanında açılır; `/api` və `/hubs` sorğuları Vite proxy ilə backend-ə gedir.

## Testlər

```bash
# Backend (inteqrasiya testləri Docker tələb edir)
dotnet test backend/Cinelog.sln

# Frontend
cd frontend
pnpm test
pnpm lint
```

## Deploy

- **API:** Render, kökdəki `Dockerfile` ilə. Serverdə bazanı start zamanı yeniləmək üçün `Database__MigrateOnStartup=true`.
- **Frontend:** `pnpm build`, sonra `wrangler pages deploy` ilə Cloudflare Pages-ə.

## Təşəkkür

Film məlumatları [TMDB](https://www.themoviedb.org) API-dən götürülür. Bu məhsul TMDB API-dən istifadə edir, lakin TMDB tərəfindən təsdiqlənmir və ya sertifikatlaşdırılmır.
