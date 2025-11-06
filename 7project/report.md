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

### High-Level Architecture

[Describe the overall system architecture. Consider including a diagram using mermaid or linking to an image]

```mermaid
graph TD
    A[Component A] --> B[Component B]
    B --> C[Component C]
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

- Dotnet SDK (version 8.0 or higher) — to build and run the backend
- Node.js (version 20.x or higher) — for the React frontend and Playwright tests
- Docker (latest stable release) — for containerized development and deployment.
- Git (version 2.40 or higher) — for cloning and managing the repository.
- PostgreSQL (version 15 or higher) — for local database setup if not using Docker.

### Dependencies

```bash
# Core dependencies required for LootVault

# Backend
Dotnet SDK 8.0+              # Required for building and running the ASP.NET Core backend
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

### 1. Clone the Repository

```bash
git clone https://github.com/dat515-2025/Group-4.git LootVault
cd LootVault
```

### 2. Install Dependencies

```bash
cd 7project/frontend/lootvault-ui/
npm install
cd ../../../                 # Undo `cd` command
```

### 3. Build the Application

```bash
cd 7project/backend/LootVault/
dotnet build
cd ../../../                 # Undo `cd` command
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

These are consumed by the GitHub Actions workflows `build-and-push.yml` and `deploy-to-gke.yml` and injected into the Kubernetes manifests.

If the project is run as Docker, the developer is expected to configure the `.env` file located in the `7project/` folder. It is used by `docker-compose.yml` for the backend, frontend, Postgres, Grafana, etc.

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

In Docker, these values end up as environment variables in the containers and are read in `Program.cs`.

If the developer does not use Docker or Kubernetes, they are expected to update the `appsettings*.json` files, which can be found in:

```bash
7project/backend/LootVault/appsettings.json
7project/backend/LootVault/appsettings.Development.json
```

These hold defaults for:

- JWT issuer/audience
- Stripe, Mailgun, etc. (used when environment variables are not provided)

## Deployment Instructions

There are effectively three ways to run LootVault:

- *Local manual* – multiple terminals with `dotnet run` and `npm start`
- *Docker Compose* – full stack in containers
- *GKE/Kubernetes* – cloud deployment via GitHub Actions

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

Or run both with one shell command:

```bash
bash -c 'cd 7project/backend/LootVault && dotnet run & cd 7project/frontend/lootvault-ui && npm start' # Run both frontend and backend
```

- Backend: `http://localhost:5015` (e.g.`http://localhost:5015/api/health`)
- Frontend: `http://localhost:3000`

Backend logs in this mode are stored in (as long as LOG_PATH is not overridden):

```bash
7project/backend/LootVault/logs
```

### Cloud Deployment

This setup uses Kubernetes files/manifests that can be found `7project/k8s`. It's automated through Github actions.\
It is expected for developer to have all the secrets correctly configured in their repository Github secrets (`settings/secrets/action`).

If cluster is not created yet, it can be created using something like this:

> Note: We expect that you will change project id which is `lootvault-476208` to something else same goes for the cluster name and going to update it accordingly.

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

After running this command and making sure that you have a cluster, you are expected to update deploy-to-gke.yml and build-and-push.yml that can be found in `.github/workflows` folder

These workflows will be triggered either by making some changes in one of these folders `7project/backend/Lootvault` ,`7project/frontend/lootvault-ui` or by triggering them manually through the github.

For the automatic trigger after the changes were made you expected to run (in other words to push it to the repository):

```bash
git push
```

### Verification

> Note:
>
> - Grafana and postgresql work only when running via Docker or Kubernetes.
> - In case postgresql fails it will use sqlite
> - Backend logs are stored in `7project/backend/LootVault/logs`
> - In case when trying to run docker compose it shows some sort of message about docker.sock, make sure that docker is running.

```bash
# Check if services are running
curl https://lootvault.phodra.vip/api/products
```

## Testing Instructions

### Unit Tests

```bash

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
cd ../../../                 # Undo `cd` command
```

## Usage Examples

### Basic Usage

```bash
curl http://localhost:3000/api/products
curl http://localhost:3000/api/images/random --output tmp.png
```

### Advanced Features

```bash
# Examples showcasing advanced functionality
```

---

## Presentation Video

**YouTube Link**: [Insert your YouTube link here]

**Duration**: [X minutes Y seconds]

**Video Includes**:

- [ ] Project overview and architecture
- [ ] Live demonstration of key features
- [ ] Code walkthrough
- [ ] Build and deployment showcase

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

## Progress Table

> Be honest and detailed in your assessments.
> This information is used for individual grading.
> Link to the specific commit on GitHub for each contribution.

| Task/Component                                                       | Assigned To | Status         | Time Spent | Difficulty | Notes       |
| -------------------------------------------------------------------- | ----------- | -------------- | ---------- | ---------- | ----------- |
| Project Setup & Repository                                           | [Name]      | ✅ Complete    | [X hours]  | Medium     | [Any notes] |
| [Design Document](https://github.com/dat515-2025/group-name)         | [Name]      | ✅ Complete    | [X hours]  | Easy       | [Any notes] |
| [Backend API Development](https://github.com/dat515-2025/group-name) | [Name]      | ✅ Complete    | [X hours]  | Hard       | [Any notes] |
| [Database Setup & Models](https://github.com/dat515-2025/group-name) | [Name]      | ✅ Complete    | [X hours]  | Medium     | [Any notes] |
| [Frontend Development](https://github.com/dat515-2025/group-name)    | [Name]      | 🔄 In Progress | [X hours]  | Medium     | [Any notes] |
| [Docker Configuration](https://github.com/dat515-2025/group-name)    | [Name]      | ✅ Complete    | [X hours]  | Easy       | [Any notes] |
| [Cloud Deployment](https://github.com/dat515-2025/group-name)        | [Name]      | ✅ Complete    | [X hours]  | Hard       | [Any notes] |
| [Testing Implementation](https://github.com/dat515-2025/group-name)  | [Name]      | ⏳ Pending     | [X hours]  | Medium     | [Any notes] |
| [Documentation](https://github.com/dat515-2025/group-name)           | [Name]      | ✅ Complete    | [X hours]  | Easy       | [Any notes] |
| [Presentation Video](https://github.com/dat515-2025/group-name)      | [Name]      | ✅ Complete    | [X hours]  | Medium     | [Any notes] |

**Legend**: ✅ Complete | 🔄 In Progress | ⏳ Pending | ❌ Not Started

## Hour Sheet

> Link to the specific commit on GitHub for each contribution.

---

### **jon-tj**

| Date       | Activity                     | Hours    | Description                                                                                                                                |
| ---------- | ---------------------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| 11.09.2025 | Design Document              | 3.0      | Setting up workflows and design specs                                                                                                      |
| 16.09.2025 | Design Document / Reporting  | 1.5      | Working on security features in GitHub and in design document; Created summary of development hours log                                    |
| 29.09.2025 | Review / Frontend / Backend  | 6.75     | Reviewed code and project structure; Wrote minimal frontend for backend; Hooked index page up with backend; Extended frontend with filters |
| 30.09.2025 | Backend                      | 3.5      | Tried to set up database in Postgres (failed to retrieve products); Used SQLite instead; Set up CRUD for products                          |
| 02.10.2025 | Testing / Backend / Frontend | 2.5      | Set up Playwright; Made table for campaigns; Updated frontend to show campaigns                                                            |
| 09.10.2025 | Backend                      | 1.5      | Refactor                                                                                                                                   |
| 16.10.2025 | Frontend                     | 1.5      | Stripe testing                                                                                                                             |
| 18.10.2025 | Backend / Frontend / Review  | 4.33     | Fixed user seeding; Enhanced admin features; Refactor; Stripe testing                                                                      |
| 19.10.2025 | Frontend                     | 6.5      | Stripe integration done; Designed cart site (confetti, quantity changes); Ordering and shipping refinements                                |
| 21.10.2024 | Frontend                     | 5.72     | Review code and refine shipping form                                                                                                       |
| 23.10.2024 | Frontend / Backend           | 12.67    | Fixed admin product overview dropdown; Fixed context build issues and database stuff; Product search; Product reviews                      |
| **Total**  |                              | **49.5** |                                                                                                                                            |

---

### **vaakir**

| Date       | Activity                             | Hours    | Description                                                                                      |
| ---------- | ------------------------------------ | -------- | ------------------------------------------------------------------------------------------------ |
| 07.09.2025 | Education & recap                    | 3.75     | React tutorial tic-tac-toe                                                                       |
| 11.09.2025 | Design Document                      | 3.25     | Setting up workflows and design specs                                                            |
| 29.09.2025 | Education & recap / Frontend         | 3.75     | C# recap (.NET v9); Added React frontend and connected to backend                                |
| 01.10.2025 | Backend                              | 4.0      | MS Identity (Azure) setup                                                                        |
| 02.10.2025 | Backend                              | 2.0      | MS Identity (Azure backtrack → Core)                                                             |
| 08.10.2025 | Backend / Frontend                   | 4.5      | Debugging; Added MS Core Identity; Frontend cleanup and login/register implementation; JWT setup |
| 09.10.2025 | Frontend / Backend / Review          | 4.67     | Debugging login/register; Styling and header updates; Role-based access; Dashboard; Discussions  |
| 15.10.2025 | Frontend / Backend                   | 3.34     | Dashboard development                                                                            |
| 16.10.2025 | Frontend / Backend                   | 3.34     | Dashboard and CRUD operations                                                                    |
| 23.10.2025 | Education & recap / Backend / Review | 6.0      | AI integration (Gemini, ChatGPT, Hugging Face APIs); Backend integration; Planning and recap     |
| 29.10.2025 | Frontend / Backend / Review          | 11.17    | Hugging Face frontend integration; API design; Unit tests; Recap and planning                    |
| **Total**  |                                      | **49.3** |                                                                                                  |

---

### **mr_unknown**

| Date       | Activity                                                  | Hours    | Description                                                                                                                    |
| ---------- | --------------------------------------------------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------ |
| 11.09.2025 | Design Document                                           | 3.25     | Setting up workflows and design specs                                                                                          |
| 29.09.2025 | Docker                                                    | 2.0      | Setting up Docker for backend and frontend                                                                                     |
| 02.10.2025 | Backend                                                   | 2.75     | Setting up Mailgun email service                                                                                               |
| 04.10.2025 | Backend                                                   | 3.0      | Troubleshooting Mailgun and contacting support                                                                                 |
| 06.10.2025 | Docker                                                    | 0.5      | Added Prometheus to Docker setup                                                                                               |
| 08.10.2025 | Backend                                                   | 2.0      | Added templates for emails                                                                                                     |
| 09.10.2025 | Multi-tasking                                             | 3.0      | Setup Grafana; Email verification; Health check                                                                                |
| 13.10.2025 | Backend                                                   | 5.0      | Fixed Postgres, dependencies, cleanup                                                                                          |
| 19.10.2025 | Multi-tasking                                             | 4.0      | Fixed Docker, automigrate, warnings, .env secrets                                                                              |
| 22.10.2025 | Backend                                                   | 2.0      | Admin order controller for dashboard                                                                                           |
| 23.10.2025 | Multi-tasking / Backend                                   | 3.5      | Admin order controller updates; Admin metrics; Added Serilog logging                                                           |
| 24.10.2025 | Multi-tasking                                             | 4.75     | Campaigns page, bug fixes, design tweaks                                                                                       |
| 25.10.2025 | Prometheus/Grafana / Backend / Multi-tasking / Kubernetes | 10.15    | Tracked frontend and backend metrics; Fixed DB migration; Campaign/product updates; Kompose secrets workflow; GKE deploy setup |
| 26.10.2025 | Kubernetes                                                | 2.0      | Continued GKE deploy debugging                                                                                                 |
| 27.10.2025 | Kubernetes                                                | 4.0      | Testing and fixing GKE deployment                                                                                              |
| 28.10.2025 | Multi                                                     | 4.0      | Swagger API docs; ingress and Caddyfile fixes                                                                                  |
| 29.10.2025 | Multi                                                     | 2.0      | SignalR real-time product updates                                                                                              |
| 31.10.2025 | Docker & Kubernetes                                       | 2.0      | Docker cleanup; Kubernetes optimizations                                                                                       |
| 05.11.2025 | Multi                                                     | 5.0      | Email confirmation; login/register fixes; security patches                                                                     |
| **Total**  |                                                           | **65.9** |                                                                                                                                |

---

### **Group Total: 164.7 hours**

---

## Final Reflection

### What We Learned

Docker, Kubernetes, React (JS), more C# .NET, More Github Issues/Dashboard, working under intense time pressure, GPT's still make horrible mistakes in code related to cyber security. 

### Challenges Faced

[Describe the main challenges and how you overcame them]

Connecting Stripe, Kubernetes, Docker, Github automatic deployment, React with C# .NET, AI integration. Working under intense time pressure.

### If We Did This Again

[What would you do differently? What worked well that you'd keep?]

We started really early on, and pretty aggressively too, if anything we would have wished for more time or a way smaller project such that we could spend some time to reflect and do checkups on eachother instead of distributing the work load and learning independently only. Would be better if the project was smaller and we could focus on learning from eachother through code reviews, and learning more about the deployment and cloud instead of having one person primarily focus on their own parts. Also given the high demand to get a grade we want, we were forced to use GPT's more than we'd like which effectively reduced the learning to the point where certain parts of the code were not even read over in order to finish it on time. We're all extremely effective when we work (to the point where if we go to any INDØK subjects, eg IND500, IND510, IND640, we do the lectures in 2x speed and any mandatory task in 1-2 hours), but we found ourselves spending the most time in this subject compared to any other 10stp subject in data as well so we would definitely suggest to make this subject a 10stp subject. 

### Individual Growth

#### Jon Henrik

I enjoyed working on this project, and particularly working in a well functional team with fast iterations. I have been intending to make an e-commerce website for some time, and this was a good excuse to force myself to do it. It’s definitely something I’ll be showcasing in my portfolio :)

**Learning:** I learned to work with new libraries such as `Stripe.js`, and gotten more in-depth understanding of cloud technologies and providers, such as Google Cloud.

**Challenges:** The hardest aspects were integrating Stripe for payment processing and configuring cloud deployments. These required some research and troubleshooting, but after overcoming these obstacles there was mainly smooth sailing.

#### Deividas

[Personal reflection on growth, challenges, and learning]

#### Kiran

I love the fact that we got to work with technologies that are relevant for the industry (C# .NET + REACT) and that we could apply and deploy all we have learnt from webprogramming courses into something online that anyone can checkout given a link. I grew more comfortable in C#, learnt some frontent react, how to better work with a team on complicated projects with an intense deadline. 

**Learning:** More C#, React frontend, how to combine the two, more github such as actions and dashboard. Learning that even GPT5 and Deepseek despite their advances still easily make simple cyber security errors both on the frontend and the backend. 

**Challenges:**
Setting up React frontend and having it work with .NET backend, getting AI integration to work (for free). Working under intense time pressure. Wish I could've learnt more of the cloud part though, but the other parts of the project also had to be done. 

---

**Report Completion Date**: [Date]
**Last Updated**: Nov 6, 2025
