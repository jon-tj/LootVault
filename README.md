# LootVault

## Replication
NOTE: Don't forget to change change_me parts in the appsettings.json and appsettings.Development.json
NOTE: Don't forget to change .env file content.

Without docker:
```bash
# Run backend
dotnet ef database update --project 7project/backend/LootVault
dotnet run --project 7project/backend/LootVault
```
```bash
# Run frontend in a new terminal
cd /7project/frontend/lootvault-ui
npm start
```

With docker:
```bash
# Build and deploy image
docker compose build
docker compose up
```
Home page: http://localhost:8080/
Grafana page: http://localhost:8080/grafana

## Commands

| Command                                | Description                                                              | Working Directory |
|----------------------------------------|--------------------------------------------------------------------------|-----------------|
| `python development-logs/summarize.py` | Create report of working hours grouped by contributor and tag.           | `.`             |
| `dotnet run`                           | Start backend                                                            | `7project/backend/LootVault` |
| `npm start`                            | Run all Playwright tests. Make sure backend is running first!            | `7project/frontend/lootvault-ui` |
| `npx playwright test`                  | Run all Playwright tests. Make sure backend is running first!            | `7project/frontend/lootvault-ui` |
| `docker compose up -d`                 | Run docker compose in the background                                     | `.` |
