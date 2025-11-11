# Project Report

> **Instructions**:
> This template provides the structure for your project report.
> Replace the placeholder text with your actual content.
> Remove instructions that are not relevant for your project, but leave the headings along with a (NA) label.

## Project Overview

**Project Name**: LootVault

**Group Members**:

- 266582, Deividas Strungys, Ferrs88
- 257052, Jon Henrik Tjemsland, jon-tj
- 267201, Kiran Vågen, Vaakir

**Brief Description**:
LootVault is an e-commerce website for customers to find and order gaming-related products, such as franchise-specific merch and in-game buffs.
It aims to provide a complete shopping experience with fun discovery and accessible design.
Scalability targets up to 10k concurrent users with caching, monitoring, and performance goals under 1s page load.

## Architecture Overview

(Consider checking out [design.md](../6design/design.md))

### High-Level Architecture

[Describe the overall system architecture. Consider including a diagram using mermaid or linking to an image]

```mermaid
graph TB
    subgraph "Client Layer"
        UI[React Frontend<br/>SignalR Client]
    end

    subgraph "Load Balancer & Reverse Proxy"
        Caddy[Caddy Server]
    end

    subgraph "API Gateway & Controllers"
        Auth[Auth Controller<br/>Login/Register/Access]
        Chat[Chatbot Controller<br/>AI Assistant]
        Metrics[Metrics Controller<br/>Analytics/Performance]
        Stripe[Stripe Controller<br/>Payment Processing]
        API[API Endpoints<br/>CRUD Operations]
    end

    subgraph "SignalR Hub"
        SignalR[SignalR Hub<br/>Real-time Price Updates]
    end

    subgraph "Business Logic Layer"
        subgraph "Core Services"
            CampaignSvc[Campaign Service<br/>CRUD Operations]
            ProductSvc[Product Service<br/>CRUD Operations]
            ReviewSvc[Review Service<br/>CRUD Operations]
            OrderSvc[Order Service<br/>Order Management]
            UserSvc[User Service<br/>MS Identity/CRUD]
        end

        subgraph "Email Services"
            EmailSvc[Email Service<br/>Notification Handler]
            Gmail[Gmail Transport<br/>SMTP]
        end
    end

    subgraph "Data Access Layer"
        EF[Entity Framework Core]

        subgraph "Domain Models"
            Models[BaseEntity<br/>Campaign<br/>Category<br/>Order<br/>Product<br/>ProductReview<br/>User<br/>ISearchableEntity<br/>Result]
        end

        Context[LootContext<br/>DbContext]
    end

    subgraph "Data Storage"
        PG[(PostgreSQL<br/>Primary DB)]
        SQLite[(SQLite<br/>Fallback DB)]
        Redis[(Redis<br/>Cache Layer)]
    end

    subgraph "External Services"
        StripeAPI[Stripe API<br/>Payment Gateway]
        Mailgun[Mailgun<br/>Email Delivery]
        HF[HuggingFace<br/>DeepSeek AI]
    end

    subgraph "DevOps & Monitoring"
        subgraph "CI/CD"
            GHA[GitHub Actions<br/>Automation]
        end

        subgraph "Container Orchestration"
            Docker[Docker Compose/Image<br/>Local Dev]
            K8s[Kubernetes/GKE<br/>Production]
        end

        subgraph "Observability"
            Prom[Prometheus<br/>Metrics Collection]
            Graf[Grafana<br/>Visualization]
            Serilog[Serilog<br/>Logging]
        end

        subgraph "Testing"
            Tests[E2E Tests<br/>Unit Tests]
        end
    end

    %% Client connections
    UI --> Caddy

    %% Caddy routing
    Caddy --> Auth
    Caddy --> Chat
    Caddy --> Metrics
    Caddy --> Stripe
    Caddy --> API
    Caddy --> SignalR

    %% SignalR real-time updates
    SignalR -.->|Real-time Updates| UI
    ProductSvc --> SignalR

    %% Controller to Service connections
    Auth --> UserSvc
    Chat -.->|API Call| HF
    API --> CampaignSvc
    API --> ProductSvc
    API --> ReviewSvc
    API --> OrderSvc
    API --> UserSvc
    Stripe -.->|API Call| StripeAPI

    %% Service layer connections
    OrderSvc --> EmailSvc
    CampaignSvc --> EmailSvc
    EmailSvc --> Gmail
    EmailSvc -.->|API Call| Mailgun

    %% Data access
    CampaignSvc --> EF
    ProductSvc --> EF
    ReviewSvc --> EF
    OrderSvc --> EF
    UserSvc --> EF

    EF --> Models
    EF --> Context
    Context --> PG
    Context --> SQLite

    %% Caching
    ProductSvc -.->|Cache| Redis
    CampaignSvc -.->|Cache| Redis
    OrderSvc -.->|Cache| Redis

    %% Monitoring connections
    API --> Serilog
    CampaignSvc --> Serilog
    ProductSvc --> Serilog
    OrderSvc --> Serilog
    Metrics --> Prom
    Prom --> Graf

    %% DevOps flow
    GHA -->|Builds| Docker
    Docker -->|Images for| K8s
    Tests -.->|Validates| API
    K8s -.->|Orchestrates| Caddy

    classDef frontend fill:#61dafb,stroke:#333,stroke-width:2px,color:#000
    classDef backend fill:#512bd4,stroke:#333,stroke-width:2px,color:#fff
    classDef data fill:#336791,stroke:#333,stroke-width:2px,color:#fff
    classDef external fill:#ff9900,stroke:#333,stroke-width:2px,color:#000
    classDef devops fill:#2496ed,stroke:#333,stroke-width:2px,color:#fff

    class UI,Mobile frontend
    class Auth,Chat,Metrics,Stripe,API,SignalR,CampaignSvc,ProductSvc,ReviewSvc,OrderSvc,UserSvc,EmailSvc,Gmail,EF,Context,Models backend
    class PG,SQLite,Redis data
    class StripeAPI,Mailgun,HF external
    class GHA,Docker,K8s,Prom,Graf,Serilog,Tests,Caddy devops
```

### Components

- **Testing**:
  Validates system functionality and performance through automated and manual tests to ensure stability before release. Includes end-to-end testing and unit tests.

- **Email Service**:
  Sends notifications such as order confirmations and promotional messages to users.

- **Campaign and Product Services**:
  Handles CRUD for campaigns and products.

- **Review Service**:
  Handles CRUD for user reviews and displaying on product pages.

- **User Service**:
  Handles CRUD for user accounts and GET-ing user-specific data.

- **Auth Controller**:
  Oversees login, registration, and access control for users and admins.

- **Chatbot Controller**:
  Provides automated chat assistance using DeepSeek hosted on HuggingFace.

- **Metrics Controller**:
  Collects and exposes usage, performance, and sales metrics for monitoring and analysis.

- **Stripe Controller**:
  Processes payments, refunds, and transactions securely.

- **React Frontend**:
  Delivers a responsive and accessible user interface for browsing and shopping.

- **Monitoring**:
  Tracks system performance, uptime, and errors to maintain reliability and availability.

### Technologies Used

- **Backend**: ASP.NET Core (.NET 8/9), Entity Framework Core, SignalR, Serilog
- **Frontend**: React, Caddy
- **Database**: PostgreSQL (primary), SQLite (fallback)
- **Cache**: Redis
- **Cloud Services**: GitHub Actions, GKE (Google Kubernetes Engine)
- **Container Orchestration**: Docker Compose, Kubernetes
- **Monitoring**: Prometheus, Grafana
- **Other**: Stripe, Mailgun, Gmail SMTP, HuggingFace (DeepSeek)

## Prerequisites

### System Requirements

- Operating System: Linux, macOS, or Windows 10+
- Minimum RAM: 8 GB recommended for development environments.
- Storage: At least 6 GB of free disk space for project files, dependencies, and Docker images.

### Required Software

- Dotnet SDK (version 9.0 or higher) — to build and run the backend
- Node.js (version 20.x or higher) — for the React frontend and Playwright tests
- Docker (latest stable release) — for containerized development and deployment.
- Git (version 2.40 or higher) — for cloning and managing the repository.
- PostgreSQL (version 15 or higher) — for local database setup if not using Docker.

### Dependencies

```bash
# Core dependencies required for LootVault

# Backend
Dotnet SDK 9.0+              # Required for building and running the ASP.NET Core backend
ASP.NET Core Runtime 8.0+    # Backend runtime environment

# Frontend
Node.js 20+                  # Required for building and running the React frontend
npm 10+                      # Package manager for JavaScript dependencies

# Database
PostgreSQL 15+               # Production database

# Containerization and Deployment
Docker Engine 20.10+         # Containerization of backend and frontend services
Docker Compose 2.0+          # Local orchestration for multi-service setup
```

## Build Instructions

To clone this repository, you’ll need to have [Git](https://git-scm.com/) installed. Without Git, certain features, such as automatic deployment on push will not function properly if you don’t have permission to push or run actions. Below, we provide an example of how a team member would typically set up the project.  If you wish to deploy it on your own, you should **fork** this repository instead. This allows you to configure your own GitHub secrets and use the automatic deployment properly. You’ll also need to install other required software for the project to function properly. Make sure all the softwares are installed and that you’re using at least the minimum versions specified above (if defined).

### 1. Clone the Repository

To clone the repository, use the following command:

```bash
git clone https://github.com/dat515-2025/Group-4.git LootVault
cd LootVault
```

If the previous command didn't work, try the following instead:

```bash
git clone git@github.com:dat515-2025/Group-4.git LootVault
cd LootVault
```

### 2. Install Dependencies

Next, we’ll install the required dependencies for both the frontend and backend:

- **Frontend**:

  ```bash
  cd 7project/frontend/lootvault-ui/
  npm install
  cd ../../../
  # If for any reason there is something you need to add, or wonder how was added
  # Simply take a look at https://github.com/dat515-2025/Group-4/blob/main/development-logs/commands.txt
  # Which should contain all commands we ran to add dependencies etc.
  ```

- **Backend**:

  ```bash
  cd 7project/backend/LootVault/
  dotnet run
  # Click ctrl+c (win) or control + c (mac)
  dotnet restore
  cd ../../../
  ```

### 3. Build the Application

- **Frontend**:

  ```bash
  cd 7project/frontend/lootvault-ui/
  cd ../../../
  npm build
  ```

- **Backend**:

  ```bash
  cd 7project/backend/LootVault/
  dotnet build
  cd ../../../
  ```

### 4. Configuration

Required Github secrets (`settings/secrets/action`) for the GKE (Google Kubernetes Engine) deployment:

| Secret Name                 | Description                                    |
| --------------------------- | ---------------------------------------------- |
| `FROM_EMAIL`                | Default sender email                           |
| `GCP_PROJECT_ID`            | GCP project identifier                         |
| `GCP_SA_KEY`                | Base64-encoded GCP service account key         |
| `GCP_SERVICE_ACCOUNT_EMAIL` | GCP service account email                      |
| `GMAIL_PASSWORD`            | Gmail password                                 |
| `GMAIL_USER`                | Gmail username                                 |
| `GRAFANA_ADMIN_PASSWORD`    | Grafana admin password                         |
| `GRAFANA_ADMIN_USER`        | Grafana admin username                         |
| `HUGGINGFACE_API_TOKEN`     | HuggingFace API key                            |
| `JWT_SECRET`                | JWT signing secret                             |
| `MAILGUN_API_KEY`           | Mailgun API key                                |
| `MAILGUN_DOMAIN`            | Mailgun domain                                 |
| `POSTGRES_DB`               | PostgreSQL database name                       |
| `POSTGRES_DEV_DB`           | PostgreSQL dev database name                   |
| `POSTGRES_HOST`             | PostgreSQL host                                |
| `POSTGRES_PASSWORD`         | PostgreSQL password                            |
| `POSTGRES_PORT`             | PostgreSQL port                                |
| `POSTGRES_USER`             | PostgreSQL user                                |
| `STRIPE_PUBLISHABLE_KEY`    | Stripe public key                              |
| `STRIPE_SECRET_KEY`         | Stripe secret key                              |
| `REPO`                      | GitHub repository name (default: `containers`) |
| `GKE_CLUSTER`               | GKE cluster name                               |
| `GKE_LOCATION`              | Cluster region (e.g., `europe-west1`)          |
| `GKE_STATIC_IP`             | Static external IP for the cluster             |

These are used by the GitHub Actions workflows [`build-and-push.yml`](../.github/workflows/build-and-push.yml) and [`deploy-to-gke.yml`](../.github/workflows/deploy-to-gke.yml) and insert into the [Kubernetes manifests](./k8s/). Consider changing

If the project is run as Docker, the developer is expected to configure the [`.env`](./.env) file located in the `7project/` folder. It is used by [`docker-compose.yml`](./docker-compose.yml) for the backend, frontend, Postgres, Grafana, etc.

Example of the `.env` file:

```bash
# Avoid pushing me to the repo (with sensitive data)

# PostgreSQL
POSTGRES_HOST=postgres
POSTGRES_PORT=5432
POSTGRES_USER=lootvault
POSTGRES_PASSWORD=lootvaultpass
POSTGRES_DB=lootvault_prod_db
POSTGRES_DEV_DB=lootvault_dev_db

# Grafana
GRAFANA_ADMIN_USER=your_admin_user
GRAFANA_ADMIN_PASSWORD=your_admin_password

# [...]
```

In Docker, these values end up as environment variables in the containers and are read in the `Program.cs`.

If the developer does not use Docker or Kubernetes, they are expected to update the `appsettings*.json` files, which can be found in:

- [7project/backend/LootVault/appsettings.json](./backend/LootVault/appsettings.json)
- [7project/backend/LootVault/appsettings.Development.json](./backend/LootVault/appsettings.Development.json)


These should hold values for:

- JWT issuer/audience
- Stripe, Mailgun, etc.

> Used when environment variables are not provided.

## Deployment Instructions

There are effectively three ways to run LootVault:

- *Local manual* – multiple terminals with `dotnet run` and `npm start`
- *Docker Compose* – full stack in containers
- *GKE/Kubernetes* – cloud deployment via GitHub Actions

> Note:
> As it is right now we don't have replicas.

In order to add replicas (docker), in docker-compose add this to relevant container(s):

 ```yaml
  deploy:
    replicas: 3
    restart_policy:
      condition: on-failure
```

after those changes, run this in your terminal once:

```bash
docker swarm init
docker stack deploy -c docker-compose.yml lootvault
```

When it comes to kubernetes, consider changing `*-deployment.yaml` files.

### Local Deployment

This is the simplest setup and uses SQLite by default if Postgres env vars are not set.

```bash
cd 7project/backend/LootVault/
dotnet run
```

```bash
cd 7project/frontend/lootvault-ui/
npm start
```

Or run both of them with just one simple shell command:

```bash
bash -c 'cd 7project/backend/LootVault && dotnet run & cd 7project/frontend/lootvault-ui && npm start'
```

- Backend: `http://localhost:5015` (e.g.`http://localhost:5015/api/health`)
- Frontend: `http://localhost:3000`

Backend logs in this mode are stored in (as long as LOG_PATH is not overridden):

- [7project/backend/LootVault/logs](./backend/LootVault/logs/)

### Docker Compose

If you prefer to run the project using Docker, make sure Docker is installed and running on your system before proceeding.
Docker kind of simplifies deployment by handling both the backend, frontend, PostgreSQL, and grafana through Docker Compose.

```bash
cd 7project/
docker compose up
```

To run it in the background, use:

```bash
cd 7project/
docker compose up -d
```

To stop the containers, use:

```bash
docker compose down
```

### Cloud Deployment

This setup uses Kubernetes manifests located in `7project/k8s` and is automated via GitHub Actions.
Developers are expected to have all necessary secrets correctly configured in their repository’s GitHub Secrets (`settings/secrets/action`).

If the cluster hasn’t been created yet, you can create one using a command similar to the example below.

> **Note:** Make sure to replace the sample project ID (`lootvault-476208`) and cluster name with your own values, and update all related configurations accordingly.

```bash
gcloud beta container --project "lootvault-476208" clusters create-auto "lootvault-auto" \
--region "europe-west1" \
--release-channel "regular" \
--enable-ip-access \
--enable-google-cloud-access \
--network "projects/lootvault-476208/global/networks/gke-net" \
--subnetwork "projects/lootvault-476208/regions/europe-west1/subnetworks/gke-net" \
--scopes=https://www.googleapis.com/auth/devstorage.read_only,https://www.googleapis.com/auth/logging.write,https://www.googleapis.com/auth/monitoring,https://www.googleapis.com/auth/service.management.readonly,https://www.googleapis.com/auth/servicecontrol,https://www.googleapis.com/auth/trace.append
```

After creating and verifying your Kubernetes cluster, ensure that your GitHub Secrets are properly configured. The deployment and build workflows rely on them. Workflows that can be found in `.github/workflows` (`deploy-to-gke.yml` and `build-and-push.yml`), will handle the deployment and building part for the cloud.

These workflows are automatically triggered when changes are made in either of the following directories:

- `7project/backend/LootVault`
- `7project/frontend/lootvault-ui`

You can also trigger them manually through GitHub’s Actions tab.

To trigger an automatic deployment after making changes, simply push your updates to the repository:

```bash
git push
```

### Verification

> Note:
>
> - Grafana and PostgreSQL work only when running via Docker or Kubernetes.
> - In case PostgreSQL fails it will use SQLite
> - Backend logs are stored in `7project/backend/LootVault/logs` (when it's ran "manually")

```bash
# Check if services are running
curl https://lootvault.phodra.vip/api/products
```

When running the project with Docker, you can verify that all containers are up and running using:

```bash
docker ps
```

To monitor logs, verify requests, inspect database activity, or debug specific services:

```bash
docker logs -f lootvault-backend # backend
docker logs -f lootvault-frontend # frontend
docker logs -f postgres # postgres
```

## Testing Instructions

### Unit Tests

```bash
cd 7project/backend/lootvault-ui/
dotnet test -v
# alternatively use the testing extension
```

### Integration Tests

```bash
# Commands to run integration tests
# Any setup required for integration tests
```

### End-to-End Tests

```bash
cd 7project/frontend/lootvault-ui/
npx playwright install
npx playwright test
cd ../../../
```

## Usage Examples

### Basic Usage

```bash
curl http://localhost:3000/api/products
curl http://localhost:3000/api/images/random --output tmp.png
```

### Advanced Features

```bash
Advanced features are showcased in the video. Advanced features like AI chat bot, "product recommendation", product review and rating, email notification for the user verification, and real time product changes
```

---

## Presentation Video

Unlisted, Live since 06/11/2025 21:15

**YouTube Link**: [https://youtu.be/UfBDbnXRj_k]
**YouTube Link**: [https://www.youtube.com/watch?v=UfBDbnXRj_k]

**Duration**: [11 minutes 22 seconds]

**Video Includes**:

- [X] Project overview and architecture
- [X] Live demonstration of key features
- [X] Code walkthrough
- [X] Build and deployment showcase

## Troubleshooting

<details>
  <summary>
    Docker Compose fails with `Cannot connect to the Docker daemon` / `docker.sock` errors
  </summary>

  ---

  **Symptoms**: `docker-compose up` exits immediately with an error mentioning `docker.sock` or "daemon not running".

  **Solution**:

  1. Start Docker Desktop (Windows/macOS) or the Docker service (Linux).
  2. Re-run: `cd 7project && docker-compose up --build`

  ---

</details>

<details>
  <summary>Backend falls back to SQLite when you expected PostgreSQL</summary>

  ---

  **Symptoms**: Logs contain a warning like PostgreSQL connection details not fully provided, causing the app to fall back to SQLite.

  **Solution**:

  1. Ensure the following environment variables are set (Docker `.env` or Kubernetes secrets):
     ```bash
     POSTGRES_HOST, POSTGRES_PORT, POSTGRES_USER, POSTGRES_PASSWORD, POSTGRES_DB / POSTGRES_DEV_DB
     ```
  2. For local non-Docker runs, you can either:
     - Start Postgres locally and set env vars before `dotnet run`, or
     - Accept SQLite for simple testing.

  ---
</details>

<details>
  <summary>Frontend cannot reach the backend (CORS or network error)</summary>

  ---

  **Symptoms**: Browser console shows CORS errors or `Network Error` when calling the API.

  **Solution**:

  - For local manual development, ensure backend is running on `http://localhost:5015`.
  - CORS is configured to allow `http://localhost:3000` by default. If you change the frontend URL, update CORS in `Program.cs` or set it to match the actual origin.
  - In Docker, the frontend communicates with the backend via service names; the published ports are `8080` (frontend) and `5000` (backend).

  ---
</details>

<details>
  <summary>No metrics in Grafana</summary>

  ---

  **Symptoms**: Grafana loads but no Prometheus data is visible.

  **Solution**:

  - Ensure you are running via Docker or Kubernetes (Prometheus/Grafana are not used in plain local mode).
  - Check that `METRICS_ENABLED=1` is set in the backend environment.
  - Verify Prometheus is up: `http://localhost:9090` in Docker.
  - Check that the Prometheus target for the backend shows as “UP”.

  ---
</details>


### Debug Commands:

```bash
# Tail backend logs (local)
cd 7project/backend/LootVault/
tail -n 100 logs/log-*.txt

# Check running Docker containers
docker ps

# Inspect backend container logs
docker logs lootvault-backend

# Test backend health directly
curl http://localhost:5000/api/health

```

## Progress

> Be honest and detailed in your assessments.
> This information is used for individual grading.
> Link to the specific commit on GitHub for each contribution.

Who did what is shown in the backlog, issues without an assignee has been worked on by everyone:
https://github.com/orgs/dat515-2025/projects/5/views/1

## Hour Sheet

> Link to the specific commit on GitHub for each contribution.

### Please refer to these links to get the most accurate data on the hour sheet.

Hours has been logged in: https://github.com/dat515-2025/Group-4/blob/main/development-logs/hours.csv

Of which the table will be generated from: https://github.com/dat515-2025/Group-4/blob/main/development-logs/summarize.py

Example output:
Development Hours Report

#### Example output after running summarize.py (not up to date, please re-run code)
Total Hours by Contributor:
| Name       |   Hours |   Hours per day |   Estimated final hours |
|------------|---------|-----------------|-------------------------|
| mr_unknown | 65.9    |        1.17679  |                 77.6679 |
| vaakir (kiran)     | 58.25   |        1.04018  |                 68.6518 |
| jon-tj     | 57.4667 |        0.883333 |                 58.3    |

#### Total Hours by Tag:
| Tag                 |    Hours |
|---------------------|----------|
| Backend             | 57.3333  |
| Frontend            | 35.3333  |
| Multi-tasking       | 17.5833  |
| Kubernetes          | 11.65    |
| Multi               | 11       |
| Design Document     | 10.75    |
| Education & recap   |  8.75    |
| Documentation       |  8       |
| Review              |  3.96667 |
| Docker              |  2.5     |
| Docker & Kubernetes |  2       |
| backend             |  2       |
| Prometheus/Grafana  |  1.5     |
| Testing             |  1       |
| Reporting           |  0.25    |

### **Group Total: 175+ hours**

---

## Final Reflection

### What We Learned

We expanded our knowledge in Docker, Kubernetes, React (JS), C# .NET, and various Github features such like as Issues,Dashboard, and Actions. We also improved about ability to work effectively under intense time pressure and learned that we should not fully rely on GPT models or fully trust them, as they can sometimes produce vulnerable code that may lead to cybersecurity risks.

### Challenges Faced

[Describe the main challenges and how you overcame them]

We encountered several challenges while setting up Google Kubernetes Engine (GKE) and configuring GitHub automatic deployments. The builds frequently failed due to various issues, but we managed to overcome these problems through persistence and troubleshooting. Some of our initial fixes didn’t work, so we had to experiment with different approaches until we found the right solutions. At one point, we also faced issues with Docker or more specifically, the frontend failing to run `npm ci`. The cause was that there was mismatch between `package-lock.json` and `package.json` files. We resolved this by running `rm -rf node_modules package-lock.json` and reinstalling the dependencies, while at the same time checking the error messages until the problem(s) were fixed. Another hurdle that we had was time management. We in a way handles it by creating Issues on the GitHub, and choosing whichever looked best / wanted to work on. While it wasn't perfect and not every issue in the end was done, it gaves us a sense of progress and that helped with keeping the project moving forward.

Other things that could be mentioned would be:
Connecting Stripe, React with C# .NET, AI integration.

### If We Did This Again

[What would you do differently? What worked well that you'd keep?]

We started really early on, and pretty aggressively too, if anything we would have wished for more time or a way smaller project such that we could spend some time to reflect and do checkups on eachother instead of distributing the work load and learning independently only. Would be better if the project was smaller and we could focus on learning from eachother through code reviews (perhaps have a ruleset on the GitHub so that pushes would need to be appoved before they are pushed to the main), and learning more about the deployment and cloud instead of having one person primarily focus on their own parts. Also given the high demand to get a grade we want, we were forced to use GPT's more than we'd like which effectively reduced the learning to the point where certain parts of the code were not even read over in order to finish it on time. We're all extremely effective when we work (to the point where if we go to any INDØK subjects, eg IND500, IND510, IND640, we do the lectures in 2x speed and any mandatory task in 1-2 hours), but we found ourselves spending the most time in this subject compared to any other 10stp subject in data as well so we would definitely suggest to make this subject a 10stp subject.

### Individual Growth

#### Jon Henrik

I enjoyed working on this project, and particularly working in a well functional team with fast iterations. I have been intending to make an e-commerce website for some time, and this was a good excuse to force myself to do it. It’s definitely something I’ll be showcasing in my portfolio :)

**Learning:** I learned to work with new libraries such as `Stripe.js`, and gotten more in-depth understanding of cloud technologies and providers, such as Google Cloud.

**Challenges:** The hardest aspects were integrating Stripe for payment processing and configuring cloud deployments. These required some research and troubleshooting, but after overcoming these obstacles there was mainly smooth sailing.

#### Deividas

It was awesome experience working with two awesome and dedicated team members. Thanks to that, we managed to complete this project in an interesting way. While it might not fully be a production like workflow, where we would have push approvals and/or strict review processes, which in a way would slow down development... In the end I think we made some sacrifices and compromises due to time constraints in order to reach our goal. I'm really happy that I had the opportunity to work on this project with this team. We end up successfully deploying a website on GKE with a (HTTPS) domain.

**Learning:** I expanded my knowledge of GKE, Docker, and various GitHub related features

**Challenges:** The biggest challenge I faced was ensuring that the auto deploy and build worked correctly and that everything deployed properly on the GKE.

#### Kiran

I love the fact that we got to work with technologies that are relevant for the industry (C# .NET + REACT) and that we could apply and deploy all we have learnt from webprogramming courses into something online that anyone can checkout given a link. I grew more comfortable in C#, learnt some frontent react, how to better work with a team on complicated projects with an intense deadline.

**Learning:** More C#, React frontend, how to combine the two, more github such as actions and dashboard. Learning that even GPT5 and Deepseek despite their advances still easily make simple cyber security errors both on the frontend and the backend.

**Challenges:**
Setting up React frontend and having it work with .NET backend, getting AI integration to work (for free). Working under intense time pressure. Wish I could've learnt more of the cloud part though, but the other parts of the project also had to be done.

---

**Report Completion Date**: [Date]
**Last Updated**: Nov 7, 2025
