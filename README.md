# Project Management System

A full-stack project management application with real-time notifications, chat functionality, and comprehensive task management features.

### Credentials
Admin: admin@example.com / password123
Manager: manager@example.com / password123
Developer 1: developer1@example.com / password123
Developer 2: developer2@example.com / password123
Designer: designer@example.com / password123

## 🚀 Features

### Core Features
- **User Authentication & Authorization** - JWT-based authentication with role-based access control
- **Project Management** - Create, edit, and manage projects with team collaboration
- **Task Management** - Comprehensive task tracking with status, priority, and assignment
- **Time Tracking** - Log and track time spent on tasks and projects
- **Team Management** - Add, remove, and manage team members with different roles
- **Real-time Notifications** - Server-Sent Events (SSE) for instant notifications
- **Real-time Chat** - In-app messaging system for team communication
- **Analytics & Reporting** - Project statistics and performance metrics
- **File Attachments** - Upload and manage files for tasks and projects

### User Roles
- **ADMIN** - Full system access, can manage all projects and users
- **MANAGER** - Can manage assigned projects and team members
- **MEMBER** - Can view and work on assigned tasks

## 🛠️ Tech Stack

### Frontend
- **React 18** - Modern React with hooks and functional components
- **TypeScript** - Type-safe development
- **Redux Toolkit** - State management with RTK Query
- **Redux Saga** - Side effect management
- **React Router** - Client-side routing
- **React Hook Form** - Form handling with validation
- **Zod** - Schema validation
- **Tailwind CSS** - Utility-first CSS framework
- **Heroicons** - Beautiful SVG icons
- **Axios** - HTTP client for API calls

### Backend
- **Node.js** - JavaScript runtime
- **Express.js** - Web framework
- **TypeScript** - Type-safe development
- **Prisma** - Database ORM
- **PostgreSQL** - Primary database
- **JWT** - Authentication tokens
- **bcryptjs** - Password hashing
- **multer** - File upload handling
- **Socket.io** - Real-time communication
- **Server-Sent Events (SSE)** - Real-time notifications

### Development Tools
- **ESLint** - Code linting
- **Prettier** - Code formatting
- **Husky** - Git hooks
- **lint-staged** - Pre-commit linting

## 📋 Prerequisites

- Node.js 18+ 
- PostgreSQL 12+
- npm or yarn

## 🚀 Quick Start

### 1. Clone the Repository
```bash
git clone <repository-url>
cd L2_assessment
```

### 2. Install Dependencies
```bash
# Install backend dependencies
cd backend
npm install

# Install frontend dependencies
cd ../frontend
npm install
```

### 3. Environment Setup

#### Backend Environment (.env)
```env
# Database
DATABASE_URL="postgresql://username:password@localhost:5432/project_management"

# JWT
JWT_SECRET="your-super-secret-jwt-key"

# Server
PORT=5000
NODE_ENV=development

# File Upload
UPLOAD_PATH="./uploads"
MAX_FILE_SIZE=10485760
```

#### Frontend Environment (.env)
```env
REACT_APP_API_URL=http://localhost:5000/api
REACT_APP_WS_URL=http://localhost:5000
```

### 4. Database Setup
```bash
cd backend
npx prisma generate
npx prisma db push
npx prisma db seed
```

### 5. Start Development Servers
```bash
# Start backend (from backend directory)
npm run dev

# Start frontend (from frontend directory)
npm start
```

The application will be available at:
- Frontend: http://localhost:3000
- Backend API: http://localhost:5000

## 📁 Project Structure

```
L2_assessment/
├── backend/
│   ├── src/
│   │   ├── controllers/     # Request handlers
│   │   ├── middleware/      # Custom middleware
│   │   ├── routes/          # API routes
│   │   ├── services/        # Business logic
│   │   ├── utils/           # Utility functions
│   │   └── types/           # TypeScript types
│   ├── prisma/
│   │   └── schema.prisma    # Database schema
│   └── uploads/             # File uploads
├── frontend/
│   ├── src/
│   │   ├── components/      # Reusable components
│   │   ├── contexts/        # React contexts
│   │   ├── hooks/           # Custom hooks
│   │   ├── pages/           # Page components
│   │   ├── services/        # API services
│   │   ├── store/           # Redux store
│   │   ├── types/           # TypeScript types
│   │   └── utils/           # Utility functions
│   └── public/              # Static assets
└── docs/                    # Documentation
```

## 🔧 Recent Updates & Fixes

### Authentication & Authorization
- **Fixed Profile API calls** - Updated AuthContext to use correct profile endpoints
- **Added missing authentication middleware** - All `/me` routes now properly authenticated
- **Fixed member routes authentication** - Added `authenticateToken` middleware to all member endpoints
- **Improved error handling** - Better 401 error handling without unnecessary redirects

### Real-time Features
- **Server-Sent Events (SSE)** - Implemented real-time notifications
- **WebSocket Chat** - Real-time messaging system
- **Notification System** - Browser notifications and in-app notifications

### Task Management
- **Fixed infinite re-render issues** - Optimized useEffect dependencies
- **Added file attachments** - Tasks can now have file attachments
- **Improved task filtering** - Better search and filter functionality
- **Role-based task access** - Different permissions for different user roles

### Project Management
- **Project statistics** - Real-time project metrics
- **Team collaboration** - Member management and role assignment
- **File management** - Project file uploads and management

## 🔐 Authentication Flow

1. **Login** - User provides credentials
2. **Token Generation** - Backend generates JWT token
3. **Token Storage** - Frontend stores token in localStorage
4. **API Requests** - Token included in Authorization header
5. **Token Validation** - Backend validates token on each request
6. **Role-based Access** - Routes protected by user roles

## 📊 API Endpoints

### Authentication
- `POST /api/auth/login` - User login
- `POST /api/auth/register` - User registration
- `GET /api/auth/me` - Get current user profile

### Users & Profile
- `GET /api/users/me` - Get current user profile
- `PUT /api/users/me` - Update current user profile
- `PUT /api/users/me/password` - Change password
- `GET /api/users/me/stats` - Get user statistics
- `GET /api/users/members` - Get all members (Admin only)

### Projects
- `GET /api/projects` - Get all projects
- `POST /api/projects` - Create new project
- `GET /api/projects/:id` - Get project details
- `PUT /api/projects/:id` - Update project
- `DELETE /api/projects/:id` - Delete project

### Tasks
- `GET /api/tasks` - Get all tasks
- `POST /api/tasks` - Create new task
- `GET /api/tasks/:id` - Get task details
- `PUT /api/tasks/:id` - Update task
- `DELETE /api/tasks/:id` - Delete task

### Time Tracking
- `GET /api/time-entries` - Get time entries
- `POST /api/time-entries` - Create time entry
- `PUT /api/time-entries/:id` - Update time entry
- `DELETE /api/time-entries/:id` - Delete time entry

### Notifications
- `GET /api/notifications` - Get notifications
- `PUT /api/notifications/:id/read` - Mark notification as read
- `GET /api/notifications/sse` - SSE connection for real-time notifications

## 🎯 Key Features Implementation

### Real-time Notifications (SSE)
```typescript
// Frontend SSE hook
const useSSENotifications = (options: SSEOptions = {}) => {
  // Establishes SSE connection for real-time notifications
  // Handles connection, reconnection, and event processing
}
```

### Real-time Chat
```typescript
// WebSocket chat implementation
const useChat = () => {
  // Manages real-time messaging
  // Handles message sending, receiving, and typing indicators
}
```

### File Uploads
```typescript
// Multer configuration for file uploads
const upload = multer({
  storage: multer.diskStorage({
    destination: './uploads/',
    filename: (req, file, cb) => {
      // Generate unique filename
    }
  }),
  limits: { fileSize: 10 * 1024 * 1024 } // 10MB limit
});
```

## 🐛 Common Issues & Solutions

### Authentication Issues
- **Token not found**: Check localStorage for token
- **401 errors**: Verify backend authentication middleware
- **Role access denied**: Check user role permissions

### Real-time Issues
- **SSE connection failed**: Check backend SSE endpoint
- **Chat not working**: Verify WebSocket connection
- **Notifications not showing**: Check browser notification permissions

### Database Issues
- **Connection failed**: Verify DATABASE_URL in .env
- **Migration errors**: Run `npx prisma db push`
- **Seed data missing**: Run `npx prisma db seed`

## 🧪 Testing

### Backend Testing
```bash
cd backend
npm test
```

### Frontend Testing
```bash
cd frontend
npm test
```

### E2E Testing
```bash
npm run test:e2e
```

## 📦 Deployment

### Backend Deployment
1. Set production environment variables
2. Build the application: `npm run build`
3. Start production server: `npm start`

### Frontend Deployment
1. Update API URLs for production
2. Build the application: `npm run build`
3. Deploy build folder to hosting service

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License.

## 🆘 Support

For support and questions:
- Create an issue in the repository
- Check the documentation
- Review common issues section

## 🔄 Version History

### v1.0.0 (Current)
- Complete project management system
- Real-time notifications and chat
- File upload functionality
- Role-based access control
- Comprehensive task management
- Time tracking system
- Analytics and reporting

---



**Built with ❤️ using modern web technologies** 