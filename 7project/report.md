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

- **Backend**: ASP.net,
- **Database**: PostgreSQL and SQLite for testing
- **Cloud Services**: GitHub Actions, GKE (aka. Google Kubernetes Engine)
- **Container Orchestration**: [e.g., Docker, Kubernetes]
- **Other**: Prometheus, Grafana,

## Prerequisites

### System Requirements

- Operating System: Compatible with Linux, macOS, and Windows 10 or later.
- Minimum RAM: 8 GB recommended for development environments.
- Storage: At least 6 GB of free disk space for project files, dependencies, and Docker images.

### Required Software

- Dotnet SDK (version 8.0 or higher) — to build and run the backend services.
- Node.js (version 20.x or higher) — required for running the React frontend.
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

```bash
# `appsettings.json` contains the variables to update, including:
Mailgun key + domain
GMail username + password
JWT key
Stripe key
# Grafana, HuggingFace, Postgres are stored in GitHub secrets.
```

```bash
# If we run this as docker --> not kubernetes:
# Edit .env , which can be found here: 7project/.env
```

## Deployment Instructions

### Local Deployment

```bash
cd 7project/backend/LootVault/
dotnet run
cd ../../../                 # Undo `cd` command
```

```bash
bash -c 'cd 7project/backend/LootVault && dotnet run & cd 7project/frontend/lootvault-ui && npm start' # Run both frontend and backend
```

### Cloud Deployment

```bash
git push
```

### Verification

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

### Common Issues

#### Issue 1: [Common problem]

**Symptoms**: [What the user sees]
**Solution**: [Step-by-step fix]

#### Issue 2: [Another common problem]

**Symptoms**: [What the user sees]
**Solution**: [Step-by-step fix]

### Debug Commands

```bash
# Useful commands for debugging
# Log viewing commands
# Service status checks
```

---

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

### [Team Member 1 Name]

| Date      | Activity            | Hours      | Description                         |
| --------- | ------------------- | ---------- | ----------------------------------- |
| [Date]    | Initial Setup       | [X.X]      | Repository setup, project structure |
| [Date]    | Backend Development | [X.X]      | Implemented user authentication     |
| [Date]    | Testing             | [X.X]      | Unit tests for API endpoints        |
| [Date]    | Documentation       | [X.X]      | Updated README and design doc       |
| **Total** |                     | **[XX.X]** |                                     |

### [Team Member 2 Name]

| Date      | Activity             | Hours      | Description                               |
| --------- | -------------------- | ---------- | ----------------------------------------- |
| [Date]    | Frontend Development | [X.X]      | Created user interface mockups            |
| [Date]    | Integration          | [X.X]      | Connected frontend to backend API         |
| [Date]    | Deployment           | [X.X]      | Docker configuration and cloud deployment |
| [Date]    | Testing              | [X.X]      | End-to-end testing                        |
| **Total** |                      | **[XX.X]** |                                           |

### [Team Member 3 Name] (if applicable)

| Date      | Activity                 | Hours      | Description                      |
| --------- | ------------------------ | ---------- | -------------------------------- |
| [Date]    | Database Design          | [X.X]      | Schema design and implementation |
| [Date]    | Cloud Configuration      | [X.X]      | AWS/GCP setup and configuration  |
| [Date]    | Performance Optimization | [X.X]      | Caching and query optimization   |
| [Date]    | Monitoring               | [X.X]      | Logging and monitoring setup     |
| **Total** |                          | **[XX.X]** |                                  |

### Group Total: [XXX.X] hours

---

## Final Reflection

### What We Learned

[Reflect on the key technical and collaboration skills learned during this project]

### Challenges Faced

[Describe the main challenges and how you overcame them]

### If We Did This Again

[What would you do differently? What worked well that you'd keep?]

### Individual Growth

#### [Team Member 1 Name]

[Personal reflection on growth, challenges, and learning]

#### [Team Member 2 Name]

[Personal reflection on growth, challenges, and learning]

#### [Team Member 3 Name] (if applicable)

[Personal reflection on growth, challenges, and learning]

---

**Report Completion Date**: [Date]
**Last Updated**: [Date]
