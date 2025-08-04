# Project Management System - Architecture Diagrams

## 1. System Architecture Overview

```mermaid
graph TB
    subgraph "Client Layer"
        UI[React Frontend]
        Mobile[Mobile App - Future]
    end
    
    subgraph "API Gateway Layer"
        API[Express.js API Gateway]
        Auth[Authentication Service]
        RateLimit[Rate Limiting]
    end
    
    subgraph "Application Layer"
        UserService[User Service]
        ProjectService[Project Service]
        TaskService[Task Service]
        TimeService[Time Tracking Service]
        NotificationService[Notification Service]
        ChatService[Chat Service]
        FileService[File Service]
    end
    
    subgraph "Data Layer"
        PostgreSQL[(PostgreSQL Database)]
        Redis[(Redis Cache)]
        S3[(S3 Storage)]
    end
    
    subgraph "Real-time Layer"
        SSE[Server-Sent Events]
        WebSocket[Socket.io WebSocket]
    end
    
    subgraph "Infrastructure"
        Docker[Docker Containers]
        LocalStack[LocalStack - AWS Services]
        Nginx[Nginx - Load Balancer]
    end
    
    UI --> API
    Mobile --> API
    API --> Auth
    API --> RateLimit
    API --> UserService
    API --> ProjectService
    API --> TaskService
    API --> TimeService
    API --> NotificationService
    API --> ChatService
    API --> FileService
    
    UserService --> PostgreSQL
    ProjectService --> PostgreSQL
    TaskService --> PostgreSQL
    TimeService --> PostgreSQL
    NotificationService --> Redis
    ChatService --> Redis
    FileService --> S3
    
    NotificationService --> SSE
    ChatService --> WebSocket
    
    SSE --> UI
    WebSocket --> UI
    
    Docker --> LocalStack
    Docker --> Nginx
```

## 2. Component Architecture

```mermaid
graph TB
    subgraph "Frontend Components"
        App[App.tsx]
        Router[React Router]
        
        subgraph "Pages"
            Login[Login Page]
            Dashboard[Dashboard]
            Projects[Projects Page]
            Tasks[Tasks Page]
            Profile[Profile Page]
            Chat[Chat Page]
        end
        
        subgraph "Contexts"
            AuthContext[Auth Context]
            SocketContext[Socket Context]
            NotificationContext[Notification Context]
        end
        
        subgraph "Store"
            ReduxStore[Redux Store]
            RTKQuery[RTK Query]
            ReduxSaga[Redux Saga]
        end
        
        subgraph "Services"
            APIService[API Service]
            SocketService[Socket Service]
            FileService[File Service]
        end
    end
    
    subgraph "Backend Services"
        ExpressApp[Express App]
        
        subgraph "Controllers"
            AuthController[Auth Controller]
            UserController[User Controller]
            ProjectController[Project Controller]
            TaskController[Task Controller]
            TimeController[Time Controller]
            NotificationController[Notification Controller]
            ChatController[Chat Controller]
        end
        
        subgraph "Middleware"
            AuthMiddleware[Auth Middleware]
            ValidationMiddleware[Validation Middleware]
            ErrorMiddleware[Error Middleware]
            FileUploadMiddleware[File Upload Middleware]
        end
        
        subgraph "Services"
            UserService[User Service]
            ProjectService[Project Service]
            TaskService[Task Service]
            TimeService[Time Service]
            NotificationService[Notification Service]
            ChatService[Chat Service]
            FileService[File Service]
        end
        
        subgraph "Database"
            Prisma[Prisma ORM]
            PostgreSQL[(PostgreSQL)]
        end
    end
    
    App --> Router
    Router --> Login
    Router --> Dashboard
    Router --> Projects
    Router --> Tasks
    Router --> Profile
    Router --> Chat
    
    App --> AuthContext
    App --> SocketContext
    App --> NotificationContext
    
    App --> ReduxStore
    ReduxStore --> RTKQuery
    ReduxStore --> ReduxSaga
    
    RTKQuery --> APIService
    ReduxSaga --> SocketService
    ReduxSaga --> FileService
    
    APIService --> ExpressApp
    SocketService --> ExpressApp
    FileService --> ExpressApp
    
    ExpressApp --> AuthController
    ExpressApp --> UserController
    ExpressApp --> ProjectController
    ExpressApp --> TaskController
    ExpressApp --> TimeController
    ExpressApp --> NotificationController
    ExpressApp --> ChatController
    
    AuthController --> AuthMiddleware
    UserController --> AuthMiddleware
    ProjectController --> AuthMiddleware
    TaskController --> AuthMiddleware
    TimeController --> AuthMiddleware
    NotificationController --> AuthMiddleware
    ChatController --> AuthMiddleware
    
    AuthController --> UserService
    UserController --> UserService
    ProjectController --> ProjectService
    TaskController --> TaskService
    TimeController --> TimeService
    NotificationController --> NotificationService
    ChatController --> ChatService
    
    UserService --> Prisma
    ProjectService --> Prisma
    TaskService --> Prisma
    TimeService --> Prisma
    NotificationService --> Prisma
    ChatService --> Prisma
    
    Prisma --> PostgreSQL
```

## 3. Authentication Flow

```mermaid
sequenceDiagram
    participant U as User
    participant F as Frontend
    participant A as Auth Controller
    participant S as User Service
    participant D as Database
    participant C as Context
    
    U->>F: Enter credentials
    F->>A: POST /api/auth/login
    A->>S: Validate credentials
    S->>D: Query user by email
    D-->>S: User data
    S->>S: Hash password comparison
    S-->>A: User data + JWT token
    A-->>F: {token, user}
    F->>C: Store token & user
    F->>F: Redirect to dashboard
    F->>C: Initialize socket connection
    C->>F: Set authenticated state
```

## 4. Real-time Communication Flow

```mermaid
sequenceDiagram
    participant U1 as User 1
    participant F1 as Frontend 1
    participant WS as WebSocket Server
    participant F2 as Frontend 2
    participant U2 as User 2
    
    U1->>F1: Send message
    F1->>WS: emit('send-message', data)
    WS->>WS: Process message
    WS->>F2: emit('new-message', data)
    F2->>U2: Display message
    F2->>F2: Update chat UI
    F2->>F2: Show notification
```

## 5. Task Management Flow

```mermaid
flowchart TD
    A[User Creates Task] --> B{User Role?}
    B -->|Admin| C[Can Create Any Task]
    B -->|Manager| D[Can Create in Assigned Projects]
    B -->|Member| E[Can Create in Assigned Projects]
    
    C --> F[Save Task to Database]
    D --> F
    E --> F
    
    F --> G[Send Notification]
    G --> H[Update Project Statistics]
    H --> I[Real-time Updates]
    I --> J[Update Dashboard]
    
    K[User Updates Task] --> L{Task Status Changed?}
    L -->|Yes| M[Send Status Notification]
    L -->|No| N[Regular Update]
    M --> O[Update Project Progress]
    N --> O
    O --> I
```

## 6. File Upload Flow

```mermaid
sequenceDiagram
    participant U as User
    participant F as Frontend
    participant M as Multer Middleware
    participant S as File Service
    participant S3 as S3 Storage
    participant D as Database
    
    U->>F: Select file
    F->>M: POST /api/upload
    M->>M: Validate file
    M->>S: Process file
    S->>S3: Upload to S3
    S3-->>S: File URL
    S->>D: Save file metadata
    D-->>S: File record
    S-->>M: File info
    M-->>F: File uploaded
    F->>F: Update UI
```

## 7. Notification System Flow

```mermaid
flowchart TD
    A[Event Occurs] --> B{Event Type?}
    B -->|Task Created| C[Task Notification]
    B -->|Task Updated| D[Status Notification]
    B -->|Message Sent| E[Chat Notification]
    B -->|Project Update| F[Project Notification]
    
    C --> G[Create Notification Record]
    D --> G
    E --> G
    F --> G
    
    G --> H[Store in Database]
    H --> I[Send SSE Event]
    I --> J[Client Receives Event]
    J --> K[Update Notification UI]
    K --> L[Show Browser Notification]
    
    M[User Reads Notification] --> N[Mark as Read]
    N --> O[Update Database]
    O --> P[Update UI]
```

## 8. Database Schema Overview

```mermaid
erDiagram
    User {
        uuid id PK
        string email
        string password
        string firstName
        string lastName
        enum role
        datetime createdAt
        datetime updatedAt
    }
    
    Project {
        uuid id PK
        string name
        string description
        enum status
        datetime startDate
        datetime endDate
        uuid createdBy FK
        datetime createdAt
        datetime updatedAt
    }
    
    Task {
        uuid id PK
        string title
        string description
        enum status
        enum priority
        datetime dueDate
        uuid projectId FK
        uuid assignedTo FK
        uuid createdBy FK
        datetime createdAt
        datetime updatedAt
    }
    
    TimeEntry {
        uuid id PK
        string description
        integer duration
        datetime startTime
        datetime endTime
        uuid taskId FK
        uuid userId FK
        datetime createdAt
        datetime updatedAt
    }
    
    Notification {
        uuid id PK
        string title
        string message
        enum type
        boolean isRead
        uuid userId FK
        datetime createdAt
    }
    
    Message {
        uuid id PK
        string content
        uuid senderId FK
        uuid projectId FK
        datetime createdAt
    }
    
    File {
        uuid id PK
        string filename
        string originalName
        string mimeType
        integer size
        string url
        uuid uploadedBy FK
        uuid projectId FK
        uuid taskId FK
        datetime createdAt
    }
    
    ProjectMember {
        uuid id PK
        uuid projectId FK
        uuid userId FK
        enum role
        datetime joinedAt
    }
    
    User ||--o{ Project : creates
    User ||--o{ Task : creates
    User ||--o{ Task : assigned_to
    User ||--o{ TimeEntry : logs
    User ||--o{ Notification : receives
    User ||--o{ Message : sends
    User ||--o{ File : uploads
    User ||--o{ ProjectMember : is_member
    
    Project ||--o{ Task : contains
    Project ||--o{ Message : has
    Project ||--o{ File : contains
    Project ||--o{ ProjectMember : has_members
    
    Task ||--o{ TimeEntry : tracked_by
    Task ||--o{ File : has_attachments
```

## 9. Deployment Architecture

```mermaid
graph TB
    subgraph "Production Environment"
        LB[Load Balancer - Nginx]
        
        subgraph "Application Servers"
            App1[App Server 1]
            App2[App Server 2]
            App3[App Server 3]
        end
        
        subgraph "Database Cluster"
            DB1[(PostgreSQL Primary)]
            DB2[(PostgreSQL Replica)]
            DB3[(PostgreSQL Replica)]
        end
        
        subgraph "Cache Layer"
            Redis1[(Redis Primary)]
            Redis2[(Redis Replica)]
        end
        
        subgraph "Storage"
            S3[(AWS S3)]
            CDN[CloudFront CDN]
        end
        
        subgraph "Monitoring"
            Prometheus[Prometheus]
            Grafana[Grafana]
            ELK[ELK Stack]
        end
    end
    
    LB --> App1
    LB --> App2
    LB --> App3
    
    App1 --> DB1
    App2 --> DB1
    App3 --> DB1
    
    DB1 --> DB2
    DB1 --> DB3
    
    App1 --> Redis1
    App2 --> Redis1
    App3 --> Redis1
    
    Redis1 --> Redis2
    
    App1 --> S3
    App2 --> S3
    App3 --> S3
    
    S3 --> CDN
    
    App1 --> Prometheus
    App2 --> Prometheus
    App3 --> Prometheus
    
    Prometheus --> Grafana
    Prometheus --> ELK
```

## 10. Security Architecture

```mermaid
graph TB
    subgraph "Security Layers"
        subgraph "Network Security"
            Firewall[Firewall]
            WAF[Web Application Firewall]
            DDoS[DDoS Protection]
        end
        
        subgraph "Application Security"
            HTTPS[HTTPS/TLS]
            CORS[CORS Policy]
            RateLimit[Rate Limiting]
            InputValidation[Input Validation]
        end
        
        subgraph "Authentication & Authorization"
            JWT[JWT Tokens]
            RBAC[Role-Based Access Control]
            SessionMgmt[Session Management]
        end
        
        subgraph "Data Security"
            Encryption[Data Encryption]
            Backup[Secure Backups]
            Audit[Audit Logging]
        end
    end
    
    subgraph "Security Monitoring"
        SIEM[SIEM System]
        IDS[Intrusion Detection]
        VulnerabilityScan[Vulnerability Scanning]
    end
    
    Firewall --> WAF
    WAF --> DDoS
    DDoS --> HTTPS
    HTTPS --> CORS
    CORS --> RateLimit
    RateLimit --> InputValidation
    InputValidation --> JWT
    JWT --> RBAC
    RBAC --> SessionMgmt
    SessionMgmt --> Encryption
    Encryption --> Backup
    Backup --> Audit
    
    Audit --> SIEM
    SIEM --> IDS
    IDS --> VulnerabilityScan
```

## 11. API Endpoints Architecture

```mermaid
graph LR
    subgraph "API Gateway"
        Gateway[Express.js Gateway]
    end
    
    subgraph "Authentication Routes"
        Login[POST /auth/login]
        Register[POST /auth/register]
        Me[GET /auth/me]
        Logout[POST /auth/logout]
    end
    
    subgraph "User Routes"
        UserProfile[GET /users/me]
        UpdateProfile[PUT /users/me]
        ChangePassword[PUT /users/me/password]
        UserStats[GET /users/me/stats]
        AllMembers[GET /users/members]
    end
    
    subgraph "Project Routes"
        Projects[GET /projects]
        CreateProject[POST /projects]
        ProjectDetails[GET /projects/:id]
        UpdateProject[PUT /projects/:id]
        DeleteProject[DELETE /projects/:id]
    end
    
    subgraph "Task Routes"
        Tasks[GET /tasks]
        CreateTask[POST /tasks]
        TaskDetails[GET /tasks/:id]
        UpdateTask[PUT /tasks/:id]
        DeleteTask[DELETE /tasks/:id]
    end
    
    subgraph "Time Tracking Routes"
        TimeEntries[GET /time-entries]
        CreateTimeEntry[POST /time-entries]
        UpdateTimeEntry[PUT /time-entries/:id]
        DeleteTimeEntry[DELETE /time-entries/:id]
    end
    
    subgraph "Notification Routes"
        Notifications[GET /notifications]
        MarkRead[PUT /notifications/:id/read]
        SSE[GET /notifications/sse]
    end
    
    subgraph "File Routes"
        Upload[POST /upload]
        Download[GET /files/:id]
        DeleteFile[DELETE /files/:id]
    end
    
    Gateway --> Login
    Gateway --> Register
    Gateway --> Me
    Gateway --> Logout
    Gateway --> UserProfile
    Gateway --> UpdateProfile
    Gateway --> ChangePassword
    Gateway --> UserStats
    Gateway --> AllMembers
    Gateway --> Projects
    Gateway --> CreateProject
    Gateway --> ProjectDetails
    Gateway --> UpdateProject
    Gateway --> DeleteProject
    Gateway --> Tasks
    Gateway --> CreateTask
    Gateway --> TaskDetails
    Gateway --> UpdateTask
    Gateway --> DeleteTask
    Gateway --> TimeEntries
    Gateway --> CreateTimeEntry
    Gateway --> UpdateTimeEntry
    Gateway --> DeleteTimeEntry
    Gateway --> Notifications
    Gateway --> MarkRead
    Gateway --> SSE
    Gateway --> Upload
    Gateway --> Download
    Gateway --> DeleteFile
```

## 12. State Management Flow

```mermaid
flowchart TD
    A[User Action] --> B[Component Dispatch]
    B --> C[Redux Action]
    C --> D[Redux Saga]
    D --> E{Action Type?}
    
    E -->|API Call| F[RTK Query]
    E -->|Socket Event| G[Socket Service]
    E -->|Local State| H[Redux Reducer]
    
    F --> I[API Request]
    I --> J[Backend Response]
    J --> K[Update Cache]
    K --> L[Component Re-render]
    
    G --> M[WebSocket Event]
    M --> N[Update State]
    N --> L
    
    H --> O[Update Store]
    O --> L
    
    L --> P[UI Update]
```

This comprehensive architecture documentation provides a complete overview of your project management system, including system architecture, component relationships, data flows, security considerations, and deployment strategies. 