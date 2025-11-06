# Design Document

| Field          | Value (fill in)                 |
| -------------- | ------------------------------- |
| Project Name   | LootVault                       |
| Team Members   | Deividas, Jon, Kiran            |
| Repository URL | github.com/dat515-2025/Group-4/ |
| Hosted URL     | https://lootvault.phodra.vip    |
| Version        | v1.0                            |
| Last Updated   | 2025-09-11                      |

## 1. Overview

LootVault is a REST-ful e-commerce website for buying plushies, cheat codes and other game-related products. Technology stack used includes ASP.NET and React.

- Problem statement: Collect game-related products into a single page and provide a fun way for customers to discover products, while also providing a whole-stack "shopping" experience online.
- Target users / personas: People who: enjoy games, like collecting, want to support their favorite brands. See user-stories.md for specifics.
- Primary objectives:
  - Functional objectives:
    - Product catalog with utility functions
    - Checkout process with payment integration
    - Admin management with metrics
    - Email purchase receipt
  - Non-functional objectives:
    - Traversable website
    - Universal design for high accessibility
    - Recommendation engine
    - Product reviews

- Non-goals:
  - real time features eg. product price change by admin updating for customers immidiately without having to reload webpage.

- Key features:
  - Add product to cart
  - Checkout
  - Admin CRUD ops for products
  - Role-based access using Microsoft Identity
  - Admin dashboard with sales and interaction metrics
  - Logging

## 2. Architecture

### High-level architecture:

Frontend:
- React
- SignalR for update live price changes

Backend:
- C# .NET
- Context:
  - LootContext

- Models:
  - BaseEntity
  - Campaign
  - Category
  - ISearchableEntity
  - Order
  - Product
  - ProductReview
  - Result
  - User

- Services:
  - Email
    - EmailService
    - GMailTransport
  - CampaignService
  - OrderService
  - ProductService
  - ReviewService
  - UserService w/MS Identity

### 2.1 System diagram

```mermaid
graph TB
    subgraph "Frontend"
        React[React App]
        SignalR[SignalR Client]
        React -.-> SignalR
    end

    subgraph "Backend"
        subgraph "Services Layer"
            PS[ProductService]
            CS[CartService]
            US[UserService]
            PayS[PaymentService]
            LS[LoggingService]
        end

        subgraph "Data Layer"
            PC[LootContext]
            CC[CartContext]
            UC[UserContext]
        end

        SHub[SignalR Hub]
    end

    subgraph "External Services"
        MSI[Microsoft Identity]
        PayGW[Payment Gateway]
    end

    %% Frontend to Backend connections
    React -->|HTTP/API| PS
    React -->|HTTP/API| CS
    React -->|HTTP/API| US
    React -->|HTTP/API| PayS
    SignalR <-->|Real-time| SHub

    %% Service to Context connections
    PS --> PC
    CS --> CC
    US --> UC
    PayS --> CC

    %% External service connections
    US --> MSI
    PayS --> PayGW

    %% Logging connections
    PS -.-> LS
    CS -.-> LS
    US -.-> LS
    PayS -.-> LS
    React -.-> LS

    %% SignalR Hub connections
    SHub --> PS
    SHub --> CS

```

```mermaid
graph TB

%% ===========================
%% FRONTEND
%% ===========================
subgraph FE["Frontend"]
    React[React SPA]
    SignalRClient[SignalR Client]
end

%% ===========================
%% BACKEND
%% ===========================
subgraph BE["Backend (.NET)"]

    %% Controllers
    subgraph Controllers
        AuthC[AuthController]
        ProductsC[ProductsController]
        CampaignC[CampaignController]
        OrdersC[AdminOrdersController]
        ReviewsC[ReviewsController]
        UserC[UserController]
        ImageC[ImageController]
        MetricsC[MetricsController]
        StripeC[StripeController]
        ChatBotC[ChatBotController]
    end

    %% Services
    subgraph Services
        ProductService
        CampaignService
        OrderService
        ReviewService
        UserService
        EmailService
        MailgunTransport
        GmailTransport
    end

    %% Data Layer
    subgraph DataLayer
        LootContext[(LootContext - EF Core)]
        Redis[(Redis - Sessions/Cache)]
        Postgres[(Postgres / SQLite)]
    end

    %% Realtime
    subgraph SignalR
        ProductHub[ProductHub]
    end

    %% Monitoring / Logging
    subgraph Monitoring
        Prometheus[Prometheus Metrics]
        Serilog[Serilog Logging]
    end
end

%% ===========================
%% EXTERNAL SERVICES
%% ===========================
subgraph External
    StripeAPI[Stripe API]
    MailgunAPI[Mailgun API]
    GmailSMTP[Gmail SMTP]
    Identity[Microsoft Identity]
end

%% ===========================
%% CONNECTIONS
%% ===========================

React -->|HTTP| AuthC
React -->|HTTP| ProductsC
React -->|HTTP| CampaignC
React -->|HTTP| ReviewsC
React -->|HTTP| UserC
React -->|HTTP| StripeC
React -->|HTTP| MetricsC
React -->|HTTP| ChatBotC

React --> SignalRClient
SignalRClient <--> ProductHub

%% Service Flow
AuthC --> UserService
ProductsC --> ProductService
CampaignC --> CampaignService
OrdersC --> OrderService
ReviewsC --> ReviewService
StripeC --> OrderService
ImageC --> LootContext
UserC --> UserService

%% Data Connections
ProductService --> LootContext
CampaignService --> LootContext
OrderService --> LootContext
ReviewService --> LootContext
UserService --> LootContext

LootContext --> Postgres
LootContext --> Redis

%% Email
EmailService --> MailgunTransport
EmailService --> GmailTransport
MailgunTransport --> MailgunAPI
GmailTransport --> GmailSMTP

%% Authentication
UserService --> Identity

%% Payment
OrderService --> StripeAPI

%% Monitoring / Logging
Serilog <-.-> AuthC
Serilog <-.-> ProductsC
Serilog <-.-> CampaignC
Serilog <-.-> OrderService
Serilog <-.-> LootContext

Prometheus <-.-> MetricsC
Prometheus <-.-> BE

```

Components:
- EmailService: Loads templates, fills placeholders, chooses a working transport (Mailgun or Gmail), measures send metrics, email transaction verification.
- GmailTransport: SMTP transport implementation using Gmail. Builds MIME messages, connects via TLS, authenticates, and sends mail. Used only if configured.
- CampaignService: Campaign CRUD management, supports admin and public queries through search. 
- ProductService: Manages product catalog operations (CRUD), inventory tracking, and product search/filtering functionality
- OrderService: Handles shopping cart operations - adding/removing items, updating quantities, cart persistence, and cart validation
- UserService: Manages user authentication and authorization through Microsoft Identity, user profiles, and role-based access control
- ReviewService: Handles product reviews, create, fetch by product, fetch by id, delete reviews, and update like/dislike counters.
- PaymentController: Processes payment transactions, integrates with payment gateways, handles order completion and receipt generation
- React App: Frontend user interface providing product browsing, cart management, checkout flow, and admin dashboard for managing the e-commerce site

Data flow:

1. **User Authentication Flow**: React → UserService → Microsoft Identity → UserContext (stores user profile/roles)
2. **Product Browsing Flow**: React → ProductService → LootContext → Database (retrieves product catalog)
3. **Cart Operations Flow**: React → CartService → CartContext → Database (persists cart state)
4. **Real-time Updates Flow**: ProductService/CartService → SignalR Hub → React (inventory updates, cart changes)
5. **Checkout Flow**: React → PaymentService → Payment Gateway + CartContext → Database (processes payment, creates order)
6. **Admin Operations Flow**: React (admin) → ProductService → LootContext → Database → SignalR Hub → All clients (CRUD operations broadcast)
7. **Logging Flow**: All services → LoggingService → For now just console

State management: Stored in database context.

External dependencies:

- **Microsoft Identity Platform**: OAuth 2.0 Connect for user authentication and authorization
- **Payment Gateway API**: Stripe for processing credit card transactions and handling payment webhooks
- **Email Service**: MailGun and Gmail (backup) for sending purchase receipts and notifications
- **Database**: PostgreSQL for data persistence
- **SignalR**: Real-time communication framework for live inventory and cart updates

### 2.2 Data model (if applicable)

- Core entities and relationships (ER sketch or brief description):

- User : UserId, Username, Email, PasswordHash, Claims (role)
- Campaign: ProductId, DiscountMethod, DiscountedValue, ValidFrom, ValidUntil
- Product: ProductId, Name, Description, Price, StockQuantity, Category
- ProductReview: ProductId, Author, Body, Rating, Likes, Dislikes, CreatedAt
- Order: OrderId, UserId, Lines, CreatedAt, ReceivedAt, ShippingDetails, Status **<-- Note that user carts are also stored as orders in the database** 
- OrderLine: OrderLineId, OrderId, ProductId, Quantity, PriceAtPurchase

- Example records or schemas (link to files or include concise snippets).
**Users**

| UserId | Username | Email          | PasswordHash | Role     |
| ------ | -------- | -------------- | ------------ | -------- |
| 1      | kiran    | kiran@mail.com | ...hash...   | Admin    |
| 2      | deiv     | deiv@mail.com  | ...hash...   | Customer |

**Products**

| ProductId | Name          | Description           | Price | Stock | Category    |
| --------- | ------------- | --------------------- | ----- | ----- | ----------- |
| 1         | Plush Pikachu | Soft toy from Pokémon | 19.99 | 120   | Plushies    |
| 2         | Cheat Code X  | Unlock hidden levels  | 4.99  | 999   | Cheat Codes |

**Orders**

| OrderId | UserId | CreatedAt  | TotalAmount | PaymentStatus |
| ------- | ------ | ---------- | ----------- | ------------- |
| 1       | 2      | 2025-09-11 | 24.98       | Paid          |

**OrderLines**

| OrderLineId | OrderId | ProductId | Quantity | PriceAtPurchase |
| ----------- | ------- | --------- | -------- | --------------- |
| 1           | 1       | 1         | 1        | 19.99           |
| 2           | 1       | 2         | 1        | 4.99            |

### 2.3 APIs (REST/gRPC/GraphQL)

RESTful API calls. Authorize endpoints using MS Identity claims in Bearer-token. See [Swagger](http://localhost:3000/admin/swagger) (authorized as admin) for complete endpoint overview. Core endpoints include:

- POST /oauth2/v2.0/authorize
- Body: ...
- Return codes:
- 200:
- ...

## 3. Technologies

List the cloud services, libraries, and tools you will use and why.

| Technology / Service   | Role / Where Used                                               | Why chosen (brief)                                                    | Alternatives considered               |
| ---------------------- | --------------------------------------------------------------- | --------------------------------------------------------------------- | ------------------------------------- |
| **ASP.NET**            | Backend framework for APIs and server-side logic                | Mature, high-performance, secure, strong Microsoft ecosystem support  | Node.js                               |
| **React (JS)**         | Frontend framework for building interactive UIs with TypeScript | Popular, component-based, large ecosystem, strong typing with TS      | Angular, Vue.js                       |
| **Microsoft Identity** | Authentication and authorization provider                       | Easy integration with ASP.NET, enterprise-grade security, SSO support | Auth0, Okta, Firebase Auth            |
| **Stripe.net**         | Payment processing integration                                  | Reliable, developer-friendly APIs, global support                     | PayPal                                |
| **SignalR**            | Real-time inventory status syncing                              | Native ASP.NET support, low latency, WebSocket fallback               | Socket.io, Firebase Realtime Database |
| **Docker**             | Containerization for consistent environments                    | Simplifies deployment, portable, widely supported                     |                                       |
| **Kubernetes**         | Orchestration for containers in production                      | Scalable, resilient, industry standard for orchestration              |                                       |
| **PostgreSQL**         | Relational database                                             | Open-source, reliable, strong feature set (JSONB, indexing)           | MySQL                                 |
| **Postman**            | API development & testing tool                                  | Widely used, easy collaboration, good automation support              |                                       |
| **Playwright**         | End-to-end testing framework                                    | Cross-browser, fast, supports modern web features                     | Puppeteer                             |
| **Mailgun**            | Email delivery service                                          | Scalable, reliable, integrates easily with .NET                       | SendGrid                              |
| **GitHub Actions**     | CI/CD for builds, tests, deployments                            | Integrated with GitHub, flexible workflows, good ecosystem            | GitLab CI/CD, Azure DevOps Pipelines  |

Notes:

- Languages & frameworks: C#, JS, (Python)
- Cloud provider and managed services (compute, DB, storage, messaging): Google Cloud
- CI/CD: GitHub Actions for build/test/deploy
- Infrastructure as Code (IaC): Docker Compose for dev; may extend to Kubernetes for production scaling.

## 4. Deployment

Describe the deployment strategy and infrastructure requirements.

- **Environments:** dev / prod.
- **Development**: Local Docker Compose setup (frontend, backend, database).
- **Production**: Cloud-based deployment with managed PostgreSQL, container orchestration, and CI/CD pipeline.

- **Runtime platform:** Kompose
- **Local**: Docker + Docker Compose.
- **Production**: Docker containers orchestrated via Kubernetes (AKS on Azure considered for integration with .NET and Microsoft Identity).
- **Serverless / PaaS**: Not used initially, but could be considered for email/queue processing.

- Infrastructure diagram (optional):

```mermaid
flowchart TB
  subgraph Cloud
    lb[Load Balancer]
    asg[Service / Deployment]
    db[(Managed DB)]
    bucket[(Object Storage)]
  end
  user((User)) --> lb --> asg --> db
  asg --> bucket
```

- Configuration & secrets: Env vars, .env files (never commit secrets).
- Build & release: Github actions
- Deployment steps: Developer pushes the code -> github action runs build and runs tests -> Builds docker image.
- Scaling strategy: Horizontal (multiple container replicas).

---

## Optional Sections

Include the sections below as applicable to your project.

### Security

- Authn/Authz model:
- Authentication handled by UserService with MS Identity (supports JWT tokens, OAuth2/OIDC).
- Authorization via role- and claims-based policies applied at service layer (ProductService, CartService, PaymentService).
- Data protection:
- Sensitive fields (passwords, tokens, payment info) encrypted.
- TLS/HTTPS:
  - Mandatory TLS 1.2+ for all frontend–backend and backend–service communications (SignalR over WebSockets secured).
- Dependency scanning:
  - CI/CD pipeline runs OWASP Dependency-Check / GitHub Dependabot.
  - Regular SAST scans to detect vulnerabilities using GitHub Code scanning/CodeQL.

### Scalability

- Expected load: realistically around 100 concurrent users. Should tolerate a peak concurrent user count of upto 10k users.
- Performance targets: index page load time < 500ms. Some content (banners etc) may be excempted but with media and all < 1000ms.
- bottlenecks
- Caching:
  - Not currently implemented but would be nice with product catalog and user sessions cached in Redis with TTL for high-read operations.
  - If we want to implement a more advanced recommendation engine using product similarity we should cache this too.

### Monitoring & Logging

- Health checks; logs; metrics (e.g., Prometheus); dashboards; alerting.

### Disaster Recovery

- Backups:
  - Code is stored on GitHub and devs laptops, this is not an issue. Database is hosted on Google Cloud, widely considered safe, not an issue.
- Restore procedures:
  - Push to GitHub to rebuild and redeploy website.
- RPO/RTO targets:
  - Website should not stay down for more than a day at a time to avoid losing customers. At least 98% uptime should be required to build trust with customers.
  - Order data and user login data highest concern in the event of data loss/leakage. Should be minimized.
- Failure scenarios:
  - Malicious hackers could gain access to login data of other users. Suspicious orders should be flagged and users suspended. Can possibly use email for recovery.

### Cost Analysis

- Main cost drivers:
  - Hosting the website for now. In future, replicas and API keys for more chatbot usage and Stripe live environment may contribute significantly as well.
- Cost-saving measures:
  - Chatbot cool-down after $n=3$ messages.
- Budget estimate:
  - Using only freemium APIs for demo and lowest tier Google Cloud, <200 NOK/year.

---

## Change Log

- v0.1 – Initial draft
- v1.0 – Final version reflecting delivered system
