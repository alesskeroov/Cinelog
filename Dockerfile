# Cinelog — bir image: .NET API + frontend (wwwroot-dan verilir). Render bu faylla build edir.

# 1) Frontend build
FROM node:22-alpine AS frontend
WORKDIR /src/frontend
RUN corepack enable
COPY frontend/package.json frontend/pnpm-lock.yaml frontend/pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile
COPY frontend/ ./
# Vite dəyişənləri build zamanı koda yazılır (Render env dəyişənlərini build arg kimi ötürür)
ARG VITE_GOOGLE_CLIENT_ID=""
ENV VITE_GOOGLE_CLIENT_ID=$VITE_GOOGLE_CLIENT_ID
RUN pnpm exec vite build

# 2) Backend publish
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS backend
WORKDIR /src
COPY backend/ ./backend/
RUN dotnet publish backend/src/Cinelog.Api/Cinelog.Api.csproj -c Release -o /app/publish

# 3) Runtime
FROM mcr.microsoft.com/dotnet/aspnet:10.0
WORKDIR /app
COPY --from=backend /app/publish ./
COPY --from=frontend /src/frontend/dist ./wwwroot
ENV ASPNETCORE_HTTP_PORTS=8080 \
    ASPNETCORE_FORWARDEDHEADERS_ENABLED=true \
    Database__MigrateOnStartup=true
EXPOSE 8080
ENTRYPOINT ["dotnet", "Cinelog.Api.dll"]
