# Project Management Dashboard - Development Documentation

## Project Overview

The Project Management Dashboard is a comprehensive web application designed for development teams to track project progress, manage tasks, and collaborate effectively. The application provides real-time updates, time tracking, analytics, chat system, and team collaboration features.

### Core Features
- **Project Management**: Create, update, and manage projects with timelines and milestones
- **Task Management**: Assign tasks to team members with priorities and status tracking
- **Team Collaboration**: Comments, file attachments, and real-time notifications
- **Time Tracking**: Log hours spent on tasks and projects with billable status
- **Progress Tracking**: Visual progress indicators and status updates
- **User Management**: Role-based access control and user profiles
- **Analytics Dashboard**: Real-time graphs and performance metrics with Redis caching
- **Real-time Chat**: Project-specific chat rooms with read receipts and typing indicators
- **Notification System**: Real-time notifications with badges and management
- **Billable Tracking**: Track billable vs non-billable work

## Architecture

The application follows a modern full-stack architecture with:

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Frontend      │    │   Backend       │    │   Database      │
│   (React)       │◄──►│   (Node.js)     │◄──►│   (PostgreSQL)  │
└─────────────────┘    └─────────────────┘    └─────────────────┘
         │                       │
         │              ┌─────────────────┐
         └──────────────►│   Socket.io     │
                        │   (Real-time)   │
                        └─────────────────┘
                                │
                        ┌─────────────────┐
                        │   Redis Cache   │
                        │   (Analytics)   │
                        └─────────────────┘
```

### Key Components
- **Frontend**: React 18 with TypeScript, Tailwind CSS, Redux Toolkit, Redux Saga
- **Backend**: Node.js with Express, TypeScript, Prisma ORM
- **Database**: PostgreSQL with comprehensive schema
- **Real-time**: Socket.io for live updates
- **Authentication**: JWT-based authentication
- **Caching**: Redis for analytics data caching
- **State Management**: Redux Toolkit with Redux Saga

## Technology Stack

### Frontend
- **React 18**: Modern React with hooks and functional components
- **TypeScript**: Type-safe development
- **Tailwind CSS**: Utility-first CSS framework
- **Redux Toolkit**: State management with modern Redux patterns
- **Redux Saga**: Side effects and API handling with generator functions
- **React Router**: Client-side routing
- **React Hook Form**: Form handling with validation
- **Zod**: Schema validation
- **Socket.io Client**: Real-time communication
- **Recharts**: Data visualization for analytics
- **Framer Motion**: Animations

### Backend
- **Node.js**: JavaScript runtime
- **Express**: Web framework
- **TypeScript**: Type-safe development
- **Prisma**: Database ORM
- **PostgreSQL**: Primary database
- **Socket.io**: Real-time communication
- **JWT**: Authentication
- **bcryptjs**: Password hashing
- **Zod**: Request validation
- **Helmet**: Security middleware
- **CORS**: Cross-origin resource sharing
- **Redis**: Caching for analytics data

### Development Tools
- **ESLint**: Code linting
- **Prettier**: Code formatting
- **Nodemon**: Development server
- **Concurrently**: Run multiple commands

## Setup Instructions

### Prerequisites
- Node.js 18+ 
- PostgreSQL 14+
- Redis 6+
- npm or yarn

### 1. Clone Repository
```bash
git clone <repository-url>
cd project-management-dashboard
```

### 2. Install Dependencies
```bash
# Install root dependencies
npm install

# Install backend dependencies
cd backend
npm install

# Install frontend dependencies
cd ../frontend
npm install
```

### 3. Database Setup
```bash
# Create PostgreSQL database
createdb project_management

# Set up environment variables
cp backend/env.example backend/.env
# Edit backend/.env with your database credentials

# Generate Prisma client
cd backend
npx prisma generate

# Run database migrations
npx prisma db push

# Seed database with sample data
npm run db:seed
```

### 4. Redis Setup
```bash
# Start Redis server
redis-server

# Or using Docker
docker run -d -p 6379:6379 redis:alpine
```

### 5. Start Development Servers
```bash
# From root directory
npm run dev
```

**Development Features:**
- **Backend**: Runs with **nodemon** for hot reloading - automatically restarts when you make code changes
- **Frontend**: Runs with React's development server with hot module replacement
- **Database**: Live connection with Prisma ORM
- **Redis**: Caching for analytics data

The application will be available at:
- Frontend: http://localhost:3000
- Backend API: http://localhost:5000
- Database: localhost:5432
- Redis: localhost:6379

## Development Workflow

### 1. Code Structure
```
├── backend/                 # Node.js backend
│   ├── src/
│   │   ├── controllers/    # Route controllers
│   │   ├── middleware/     # Express middleware
│   │   ├── routes/         # API routes
│   │   ├── services/       # Business logic
│   │   │   └── analyticsService.ts  # Analytics with Redis caching
│   │   └── utils/          # Utility functions
│   ├── prisma/             # Database schema
│   └── package.json
├── frontend/               # React frontend
│   ├── src/
│   │   ├── components/     # Reusable components
│   │   │   └── ProjectChat.tsx  # Real-time chat component
│   │   ├── pages/          # Page components
│   │   │   ├── Analytics.tsx    # Analytics dashboard
│   │   │   └── Notifications.tsx # Notification management
│   │   ├── contexts/       # React contexts
│   │   ├── services/       # API services
│   │   │   ├── analyticsApi.ts  # Analytics API
│   │   │   └── chatApi.ts       # Chat API
│   │   ├── store/          # Redux store (slices, sagas, hooks)
│   │   │   ├── slices/
│   │   │   │   ├── analyticsSlice.ts
│   │   │   │   ├── chatSlice.ts
│   │   │   │   └── notificationSlice.ts
│   │   │   └── sagas/
│   │   │       ├── analyticsSaga.ts
│   │   │       ├── chatSaga.ts
│   │   │       └── notificationSaga.ts
│   │   ├── types/          # TypeScript types
│   │   ├── hooks/          # Custom hooks
│   │   │   └── useRealTime.ts  # Real-time event handling
│   │   └── utils/          # Utility functions
│   └── package.json
└── docs/                   # Documentation
```

### 2. Development Commands
```bash
# Start development servers (with nodemon for backend hot reloading)
npm run dev

# Start backend only (without nodemon)
npm run server

# Start frontend only
npm run client

# Build for production
npm run build

# Run database migrations
npm run migrate

# Seed database
npm run seed

# Open Prisma Studio
npm run db:studio
```

### 3. Redux Architecture

The application uses Redux Toolkit with Redux Saga for state management and API handling:

#### Store Structure
```
store/
├── index.ts                    # Store configuration
├── hooks.ts                    # Typed Redux hooks
├── slices/                     # Redux Toolkit slices
│   ├── authSlice.ts           # Authentication state
│   ├── projectSlice.ts        # Project management
│   ├── taskSlice.ts           # Task management
│   ├── timeEntrySlice.ts      # Time tracking
│   ├── userSlice.ts           # User management
│   ├── notificationSlice.ts   # Notifications
│   ├── analyticsSlice.ts      # Analytics data
│   └── chatSlice.ts           # Chat system
└── sagas/                      # Redux Saga side effects
    ├── authSaga.ts            # Auth API calls
    ├── projectSaga.ts         # Project API calls
    ├── taskSaga.ts            # Task API calls
    ├── timeEntrySaga.ts       # Time entry API calls
    ├── userSaga.ts            # User API calls
    ├── notificationSaga.ts    # Notification API calls
    ├── analyticsSaga.ts       # Analytics API calls
    └── chatSaga.ts            # Chat API calls
```

#### Usage in Components
```typescript
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { loginRequest } from '../store/slices/authSlice';

// In component
const dispatch = useAppDispatch();
const { user, loading, error } = useAppSelector(state => state.auth);

// Dispatch action
dispatch(loginRequest({ email, password }));
```

### 4. Real-time Features

#### Socket.io Integration
```typescript
// Backend Socket.io setup
io.on('connection', (socket) => {
  socket.on('join-project', (projectId) => {
    socket.join(`project-${projectId}`);
  });
  
  socket.on('send-message', (data) => {
    io.to(`project-${data.projectId}`).emit('message-sent', data);
  });
});

// Frontend Socket.io integration
import { useRealTime } from '../hooks/useRealTime';

// In component
useRealTime();
```

#### Real-time Events
- **Project Updates**: Real-time project status changes
- **Task Updates**: Task assignment and status changes
- **Notifications**: Real-time notification delivery
- **Chat Messages**: Real-time messaging with read receipts
- **Typing Indicators**: Show when users are typing
- **Analytics Updates**: Real-time data updates

### 5. Caching Strategy

#### Redis Implementation
```typescript
// Backend Redis service
export const getCachedData = async (key: string) => {
  const cached = await redisClient.get(key);
  return cached ? JSON.parse(cached) : null;
};

export const setCachedData = async (key: string, data: any, ttl = 3600) => {
  await redisClient.setex(key, ttl, JSON.stringify(data));
};

export const invalidateCache = async (pattern: string) => {
  const keys = await redisClient.keys(pattern);
  if (keys.length > 0) {
    await redisClient.del(...keys);
  }
};
```

#### Cache Keys
- `analytics:overall:*` - Overall analytics data
- `analytics:project:*` - Project-specific analytics
- `analytics:user:*` - User-specific analytics
- `analytics:leaderboard` - User leaderboard data

### 6. Code Quality
- Use TypeScript for type safety
- Follow ESLint rules
- Use Prettier for formatting
- Write meaningful commit messages
- Add tests for new features

## API Documentation

### Authentication Endpoints
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `GET /api/auth/me` - Get current user profile
- `POST /api/auth/refresh` - Refresh JWT token

### Project Endpoints
- `GET /api/projects` - Get all projects
- `POST /api/projects` - Create new project
- `GET /api/projects/:id` - Get project details
- `PUT /api/projects/:id` - Update project
- `DELETE /api/projects/:id` - Delete project
- `POST /api/projects/:id/members` - Add project member
- `DELETE /api/projects/:id/members/:userId` - Remove project member

### Task Endpoints
- `GET /api/tasks` - Get all tasks
- `POST /api/tasks` - Create new task
- `GET /api/tasks/:id` - Get task details
- `PUT /api/tasks/:id` - Update task
- `DELETE /api/tasks/:id` - Delete task
- `POST /api/tasks/:id/comments` - Add comment to task
- `POST /api/tasks/:id/worklog` - Add work log entry

### Time Tracking Endpoints
- `GET /api/time-entries` - Get time entries
- `POST /api/time-entries` - Create time entry
- `PUT /api/time-entries/:id` - Update time entry
- `DELETE /api/time-entries/:id` - Delete time entry
- `GET /api/time-entries/summary` - Get time tracking summary

### User Endpoints
- `GET /api/users` - Get all users
- `GET /api/users/me` - Get current user profile
- `PUT /api/users/me` - Update user profile
- `GET /api/users/me/stats` - Get user statistics

### Notification Endpoints
- `GET /api/notifications` - Get notifications
- `PUT /api/notifications/:id/read` - Mark notification as read
- `PUT /api/notifications/read-all` - Mark all notifications as read
- `DELETE /api/notifications/:id` - Delete notification
- `DELETE /api/notifications/read` - Delete read notifications

### Analytics Endpoints
- `GET /api/analytics/overall` - Get overall analytics
- `GET /api/analytics/project/:projectId` - Get project analytics
- `GET /api/analytics/user/:userId` - Get user analytics
- `GET /api/analytics/user/me` - Get current user analytics
- `GET /api/analytics/leaderboard` - Get user leaderboard
- `GET /api/analytics/project/:projectId/progress` - Get project progress
- `GET /api/analytics/user/:userId/performance` - Get user performance
- `GET /api/analytics/trends` - Get time tracking trends
- `GET /api/analytics/billable` - Get billable analytics
- `DELETE /api/analytics/cache/clear` - Clear analytics cache

### Chat Endpoints
- `GET /api/chat/:projectId` - Get project messages
- `POST /api/chat/:projectId` - Send message
- `PUT /api/chat/:projectId/read` - Mark messages as read
- `GET /api/chat/:projectId/unread` - Get unread count
- `DELETE /api/chat/:projectId/:messageId` - Delete message

## Database Schema

### Core Tables
- **users**: User accounts and profiles
- **projects**: Project information
- **project_members**: Project team members
- **tasks**: Task information with billable status
- **comments**: Task comments
- **time_entries**: Time tracking records with billable status
- **milestones**: Project milestones
- **attachments**: File attachments
- **notifications**: User notifications with different types
- **messages**: Chat messages with read tracking

### Key Relationships
- Users can be members of multiple projects
- Tasks belong to projects and can be assigned to users
- Comments are linked to tasks and users
- Time entries are linked to tasks and users
- Notifications are linked to users
- Messages are linked to projects and users
- Read receipts are tracked in messages

### Schema Features
- **Billable Status**: Tasks and time entries have billable flags
- **Notification Types**: Different notification types (TASK_ASSIGNED, PROJECT_INVITE, etc.)
- **Read Tracking**: Messages track who has read them
- **Real-time Support**: Schema supports real-time features

## Frontend Architecture

### Component Structure
- **Layout**: Main application layout with navigation and notification badges
- **Pages**: Route-specific page components
- **Components**: Reusable UI components
- **Contexts**: React contexts for state management
- **Services**: API service functions
- **Types**: TypeScript type definitions
- **Hooks**: Custom hooks for real-time features

### State Management
- **Redux Toolkit**: Centralized state management
- **Redux Saga**: Side effects and API handling
- **React Context**: Global state (auth, socket)
- **Local State**: Component-specific state
- **Form State**: React Hook Form

### Routing
- **React Router**: Client-side routing
- **Protected Routes**: Authentication-based routing
- **Nested Routes**: Layout-based routing

### Real-time Features
- **Socket.io Client**: Real-time communication
- **useRealTime Hook**: Centralized real-time event handling
- **Real-time Updates**: Live updates for all features
- **Typing Indicators**: Show when users are typing
- **Read Receipts**: Track message read status

## Backend Architecture

### Middleware Stack
1. **Helmet**: Security headers
2. **CORS**: Cross-origin requests
3. **Rate Limiting**: Request throttling (temporarily disabled)
4. **Body Parsing**: Request body parsing
5. **Authentication**: JWT verification
6. **Error Handling**: Global error handling

### Route Structure
- **Auth Routes**: Authentication endpoints
- **Project Routes**: Project management
- **Task Routes**: Task management
- **Time Entry Routes**: Time tracking
- **User Routes**: User management
- **Notification Routes**: Notification management
- **Analytics Routes**: Analytics data with caching
- **Chat Routes**: Real-time chat system

### Database Operations
- **Prisma ORM**: Type-safe database operations
- **Migrations**: Database schema changes
- **Seeding**: Sample data population
- **Relationships**: Complex data relationships

### Caching Layer
- **Redis**: Analytics data caching
- **Cache Invalidation**: Proper cache invalidation strategies
- **Performance**: Fast data retrieval for analytics

## Deployment

### Environment Variables
```bash
# Database
DATABASE_URL="postgresql://username:password@localhost:5432/project_management"

# JWT
JWT_SECRET="your-super-secret-jwt-key"

# Server
PORT=5000
NODE_ENV=production

# CORS
CORS_ORIGIN="https://yourdomain.com"

# Redis
REDIS_URL="redis://localhost:6379"
```

### Production Build
```bash
# Build frontend
cd frontend
npm run build

# Build backend
cd ../backend
npm run build

# Start production server
npm start
```

### Docker Deployment
```dockerfile
# Backend Dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
RUN npm run build
EXPOSE 5000
CMD ["npm", "start"]
```

## Testing

### Backend Testing
```bash
# Run tests
npm test

# Run tests with coverage
npm run test:coverage

# Run tests in watch mode
npm run test:watch
```

### Frontend Testing
```bash
# Run tests
npm test

# Run tests with coverage
npm run test:coverage

# Run tests in watch mode
npm run test:watch
```

### API Testing
- Use Postman or Insomnia for API testing
- Test all endpoints with different scenarios
- Verify authentication and authorization
- Test error handling
- Test real-time features

## Troubleshooting

### Common Issues

#### Database Connection
```bash
# Check PostgreSQL status
sudo systemctl status postgresql

# Test database connection
psql -h localhost -U username -d project_management
```

#### Redis Connection
```bash
# Check Redis status
redis-cli ping

# Test Redis connection
redis-cli
```

#### Port Conflicts
```bash
# Check port usage
lsof -i :3000
lsof -i :5000
lsof -i :6379

# Kill process using port
kill -9 <PID>
```

#### Node Modules Issues
```bash
# Clear npm cache
npm cache clean --force

# Delete node_modules and reinstall
rm -rf node_modules package-lock.json
npm install
```

#### Prisma Issues
```bash
# Reset Prisma
npx prisma migrate reset

# Regenerate client
npx prisma generate

# Push schema changes
npx prisma db push
```

#### Real-time Issues
```bash
# Check Socket.io connection
# Verify CORS settings
# Check authentication tokens
```

### Debug Mode
```bash
# Backend debug
DEBUG=* npm run dev

# Frontend debug
REACT_APP_DEBUG=true npm start
```

### Logs
- Check application logs for errors
- Monitor database logs
- Review network requests in browser dev tools
- Check server console output
- Monitor Redis logs

## Contributing

### Development Guidelines
1. Follow the existing code style
2. Write meaningful commit messages
3. Add tests for new features
4. Update documentation
5. Test thoroughly before submitting

### Code Review Process
1. Create feature branch
2. Make changes and test
3. Submit pull request
4. Code review and feedback
5. Merge after approval

### Release Process
1. Update version numbers
2. Create release notes
3. Tag release
4. Deploy to production
5. Monitor for issues

## Feature-Specific Documentation

### Analytics Dashboard
- **Real-time Graphs**: Four types of graphs with live updates
- **Redis Caching**: Fast data retrieval with proper invalidation
- **Performance Metrics**: User leaderboard and project progress
- **Billable Analytics**: Track billable vs non-billable work

### Chat System
- **Project-specific Rooms**: Chat accessible only to project members
- **Read Receipts**: Track who has read messages
- **Typing Indicators**: Show when users are typing
- **Message Management**: Send, delete, and manage messages

### Notification System
- **Real-time Badges**: Live notification count in sidebar
- **Notification Types**: Different types for different events
- **Management**: Mark as read, delete, and filter notifications
- **Socket.io Integration**: Real-time delivery

### Billable Status
- **Task Billable**: Track billable status for tasks
- **Time Entry Billable**: Track billable status for time entries
- **Analytics**: Billable vs non-billable analytics
- **Default Values**: Default billable status (true)

---

This documentation provides a comprehensive guide for developing and maintaining the Project Management Dashboard. For additional support, refer to the individual component documentation or contact the development team. 