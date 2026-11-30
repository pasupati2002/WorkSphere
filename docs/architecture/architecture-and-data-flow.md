# WorkSphere Architecture and Data Flow

## 1. System Architecture

```mermaid
flowchart TB
    U[User / Browser] --> FE[Next.js Frontend]
    FE --> PROXY[Next.js API Proxy]
    PROXY --> API[Node.js / Express REST API]
    API --> DB[(PostgreSQL)]
    API --> REDIS[(Redis)]
    API --> SOCKET[Socket.IO]
    SOCKET --> U
    REDIS --> NW[Notification Worker]
    REDIS --> EW[Email Worker]
    REDIS --> WW[Webhook Worker]
    NW --> DB
    EW --> EMAIL[Resend Email Service]
    WW --> WH[External HTTPS Webhook]
    API --> FILES[Local File Storage]
    subgraph Separate Python Services - Integration Pending
        FAST[FastAPI Analytics]
        PROC[Python CSV Processor]
    end
```

## 2. Browser-to-Database Task Data Flow

```mermaid
sequenceDiagram
    participant User
    participant Frontend
    participant Proxy as Next.js API Proxy
    participant API as Express API
    participant DB as PostgreSQL
    participant Redis
    participant Worker
    User->>Frontend: Submit task
    Frontend->>Proxy: Authenticated request
    Proxy->>API: Forward access token
    API->>API: Authenticate and authorize
    API->>DB: Validate and save task
    DB-->>API: Commit result
    API->>Redis: Enqueue applicable job
    API-->>Proxy: API response
    Proxy-->>Frontend: Response
    Frontend-->>User: Display updated task
    Redis->>Worker: Deliver queued job
    Worker->>DB: Persist notification when applicable
```

## 3. Service Boundaries and Limitations

- Next.js provides the frontend and server-side API proxy.
- Express provides the main REST API and authorization.
- PostgreSQL stores application data.
- Redis and BullMQ support background jobs.
- Socket.IO provides realtime events.
- Resend is used for email delivery.
- Attachments currently use local filesystem storage, not cloud storage.
- Outbound webhooks use HTTPS delivery.
- FastAPI analytics and Python CSV processing exist separately; full integration remains pending.
- Production hosting and deployment have not been verified.

## 4. Security Boundaries

- Authenticate requests before protected resource access.
- Enforce organization and resource-level authorization.
- Scope database queries to the authenticated organization.
- Keep secrets in environment configuration, not source control.
- Validate webhook destinations to reduce SSRF risk.
- Use HTTPS and secure secret management in production.
