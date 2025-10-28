# Build
FROM mcr.microsoft.com/dotnet/sdk:9.0 AS build
WORKDIR /src
COPY . .
RUN dotnet restore
ARG CONFIG=Release
RUN dotnet build -c $CONFIG --no-restore
RUN dotnet publish -c $CONFIG -o /app --no-restore

# Runtime
FROM mcr.microsoft.com/dotnet/aspnet:9.0 AS final
WORKDIR /app

RUN apt-get update \
 && apt-get install -y --no-install-recommends ca-certificates \
 && update-ca-certificates \
 && rm -rf /var/lib/apt/lists/*

# Create deterministic user/group (UID/GID 1000)
RUN useradd -u 1000 -U -m appuser \
 && mkdir -p /logs /app/CardImages/Compiled \
 && chown -R appuser:appuser /app /logs

COPY --from=build /app ./

ENV ASPNETCORE_URLS=http://0.0.0.0:5000 \
    DOTNET_RUNNING_IN_CONTAINER=true \
    LOG_PATH=/logs \
    CARD_IMAGES_PATH=/app/CardImages

# Copy over images
COPY LootVault/CardImages /app/CardImages

EXPOSE 5000
USER appuser
ENTRYPOINT ["dotnet", "LootVault.dll"]
