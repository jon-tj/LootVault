FROM mcr.microsoft.com/dotnet/sdk:9.0 AS build
ARG BUILD_CONFIG=Release

WORKDIR /src
COPY . .
RUN --mount=type=cache,target=/root/.nuget/packages dotnet restore
RUN --mount=type=cache,target=/root/.nuget/packages dotnet build -c $BUILD_CONFIG --no-restore
RUN --mount=type=cache,target=/root/.nuget/packages dotnet publish -c $BUILD_CONFIG -o /out --no-restore -p:UseAppHost=false

FROM mcr.microsoft.com/dotnet/aspnet:9.0 AS final

WORKDIR /app

RUN useradd -u 1000 -U -m appuser && mkdir -p /logs /app/CardImages/Compiled && chown -R appuser:appuser /app /logs /app/CardImages/Compiled
VOLUME ["/logs", "/app/CardImages/Compiled"]

COPY --from=build --chown=appuser:appuser /out/ ./

COPY --chown=appuser:appuser /CardImages /app/CardImages

# COPY --chown=appuser:appuser /CardImages /opt/seed/CardImages

ENV ASPNETCORE_URLS=http://0.0.0.0:5000 DOTNET_RUNNING_IN_CONTAINER=true LOG_PATH=/logs CARD_IMAGES_PATH=/app/CardImages

EXPOSE 5000
USER appuser

ENTRYPOINT ["dotnet", "LootVault.dll"]
