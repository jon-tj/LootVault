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

- Non-goals:
  - Recommendation engine
  - Product reviews
  - Content streaming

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
- SignalR for streaming

Backend:
- Context:
  - LootContext

- Models:
  - Product
  - Cart 
  - User

- Services:
  - ProductService
  - CartService
  - User service uses MS Identity
  - PaymentService
  - LoggingService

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

Components:

- ProductService: Manages product catalog operations (CRUD), inventory tracking, and product search/filtering functionality
- CartService: Handles shopping cart operations - adding/removing items, updating quantities, cart persistence, and cart validation
- UserService: Manages user authentication and authorization through Microsoft Identity, user profiles, and role-based access control
- PaymentService: Processes payment transactions, integrates with payment gateways, handles order completion and receipt generation
- React App: Frontend user interface providing product browsing, cart management, checkout flow, and admin dashboard for managing the e-commerce site

Data flow:

1. **User Authentication Flow**: React → UserService → Microsoft Identity → UserContext (stores user profile/roles)
2. **Product Browsing Flow**: React → ProductService → LootContext → Database (retrieves product catalog)
3. **Cart Operations Flow**: React → CartService → CartContext → Database (persists cart state)
4. **Real-time Updates Flow**: ProductService/CartService → SignalR Hub → React (inventory updates, cart changes)
5. **Checkout Flow**: React → PaymentService → Payment Gateway + CartContext → Database (processes payment, creates order)
6. **Admin Operations Flow**: React (admin) → ProductService → LootContext → Database → SignalR Hub → All clients (CRUD operations broadcast)
7. **Logging Flow**: All services → LoggingService → Database/Log files (audit trail and monitoring)

State management: Stored in database context.

External dependencies:

- **Microsoft Identity Platform**: OAuth 2.0 Connect for user authentication and authorization
- **Payment Gateway API**: Stripe for processing credit card transactions and handling payment webhooks
- **Email Service**: SendGrid API for sending purchase receipts and notifications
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

- Environments: dev / staging / prod (if applicable).
- **Development**: Local Docker Compose setup (frontend, backend, database).
- **Production**: Cloud-based deployment with managed PostgreSQL, container orchestration, and CI/CD pipeline.

- Runtime platform: Docker, Compose, Kubernetes, serverless, PaaS.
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
- Deployment steps:
- Developer pushes the code -> github action runs build and runs tests -> Builts docker image.
- Scaling strategy:
- Horizontal: multiple container replicas

---

## Optional Sections

Include the sections below as applicable to your project.

### Security

- Authn/Authz model:
- Authentication handled by UserService with MS Identity (supports JWT tokens, OAuth2/OIDC).
- Authorization via role- and claims-based policies applied at service layer (ProductService, CartService, PaymentService).
- Data protection:
- Sensitive fields (passwords, tokens, payment info) encrypted at rest using AES-256.
- All PII data masked/redacted in logs. When a ToString() call is made on a PII, it should return '\*\*\*\*\*\*'.
- TLS/HTTPS:
- Mandatory TLS 1.2+ for all frontend–backend and backend–service communications (SignalR over WebSockets secured).
- Dependency scanning:
- CI/CD pipeline runs OWASP Dependency-Check / GitHub Dependabot.
- Regular SAST scans to detect vulnerabilities using SonarQube and GitHub Code scanning/CodeQL.

### Scalability

- Expected load: realistically around 100 concurrent users. Should tolerate a peak concurrent user count of upto 10k users.
- performance targets: index page load time < 500ms. Some content (banners etc) may be excempted but with media and all < 1000ms.
- bottlenecks
- caching: product catalog and user sessions cached in Redis with TTL for high-read operations.

### Monitoring & Logging

- Health checks; logs; metrics (e.g., Prometheus); dashboards; alerting.

### Disaster Recovery

- Backups; restore procedures; RPO/RTO targets; failure scenarios.

### Cost Analysis

- Main cost drivers; pricing model; cost-saving measures; budget estimate.

### References

- Links to papers, docs, blog posts, prior art, and any external resources.

---

## Change Log

- v0.1 – Initial draft
- v0.2 – Architecture updated to match implementation
- v1.0 – Final version reflecting delivered system
