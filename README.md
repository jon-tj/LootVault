# LootVault

[![Kompose Convert](https://github.com/dat515-2025/Group-4/actions/workflows/kompose-convert.yml/badge.svg)](https://github.com/dat515-2025/Group-4/actions/workflows/kompose-convert.yml) [![Build and Push Images](https://github.com/dat515-2025/Group-4/actions/workflows/build-and-push.yml/badge.svg)](https://github.com/dat515-2025/Group-4/actions/workflows/build-and-push.yml)
[![Deploy to GKE](https://github.com/dat515-2025/Group-4/actions/workflows/deploy-to-gke.yml/badge.svg)](https://github.com/dat515-2025/Group-4/actions/workflows/deploy-to-gke.yml)





## Replication

### Project requirements

| Requirement                     | Description                                          | Link                                                          |
| ------------------------------- | ---------------------------------------------------- | ------------------------------------------------------------- |
| **.NET SDK**                    | Required to build and run the backend                | [Download .NET](https://dotnet.microsoft.com/download)        |
| **Node.js**                     | Required to run the frontend                         | [Download Node.js](https://nodejs.org/en)                     |
| **Docker Desktop** | Required if you plan to run the project using Docker | [Get Docker](https://www.docker.com/products/docker-desktop/) |

### Configuration

Before starting the application, make sure to update the configuration files:

- Update appsettings.json and appsettings.Development.json — replace all `change_me` placeholders with valid values.
- Update the .env file with your environment variables.
- If you going to run it in kubernetes type of system, you are expected to have these envs in settings/secrets/action: GCP_PROJECT_ID,GCP_SA_KEY,GCP_SERVICE_ACCOUNT_EMAIL,GMAIL_PASSWORD,GMAIL_USER,GRAFANA_ADMIN_PASSWORD,GRAFANA_ADMIN_USER,JWT_SECRET,MAILGUN_API_KEY,MAILGUN_DOMAIN,POSTGRES_DB,POSTGRES_DEV_DB,POSTGRES_HOST,POSTGRES_PASSWORD,POSTGRES_PORT,POSTGRES_USER,STRIPE_PUBLISHABLE_KEY,STRIPE_SECRET_KEY

> **Note:** If you run the project without Docker, it will default to using SQLite instead of PostgreSQL

> **Note:** Grafana only works when the project is ran using Docker.

#### Without docker

##### Backend

```bash
# Run backend
cd /7project/backend/LootVault

dotnet run
```

##### Frontend

```bash
# Run frontend in a new terminal
cd /7project/frontend/lootvault-ui

# Install all the required modules/packages for the frontend
npm install

# Start the frontend
npm start
```

Home page: <http://localhost:3000/>

#### With docker

```bash
# Build and deploy image
docker compose build
docker compose up
```

Home page: <http://localhost:8080/>

#### Supporting HTTPS

For simplisity we going to use kubernetes, since pretty much everything should be already in place with some minor fixes that needed to be done.\
Inside `7project/k8s/cert-managed.yaml` change `domains`. Add correct domain(s).

Kubernetes part (gke)
[...]

Next in your domain provider add

## Commands

| Command                                | Description                                                              | Working Directory |
|----------------------------------------|--------------------------------------------------------------------------|-----------------|
| `python development-logs/summarize.py` | Create report of working hours grouped by contributor and tag.           | `.`             |
| `dotnet run`                           | Start backend                                                            | `7project/backend/LootVault` |
| `npm start`                            | Run all Playwright tests. Make sure backend is running first!            | `7project/frontend/lootvault-ui` |
| `npx playwright test`                  | Run all Playwright tests. Make sure backend is running first!            | `7project/frontend/lootvault-ui` |
| `docker compose up -d`                 | Run docker compose in the background                                     | `.` |

## Troubleshooting

- It's quite possible that kompose will generate faulty yaml in 7project/k8s. Recommendation is to go trough it and make sure that yaml files are okay. If they are not okay, it's most likely going to fail to run github action.
- In order to run docker on mac and/or windows (if docker desktop is used), it is expected for you to have docker desktop open, otherwise it will complain that it can find docker socket or something similar.
