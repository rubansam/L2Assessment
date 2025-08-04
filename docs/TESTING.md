# Testing Documentation - Project Management Dashboard

This document provides comprehensive testing guidelines and documentation for the Project Management Dashboard, covering both backend and frontend testing strategies.

## Table of Contents

1. [Testing Overview](#testing-overview)
2. [Backend Testing](#backend-testing)
3. [Frontend Testing](#frontend-testing)
4. [Test Configuration](#test-configuration)
5. [Running Tests](#running-tests)
6. [Test Coverage](#test-coverage)
7. [Best Practices](#best-practices)
8. [Continuous Integration](#continuous-integration)

## Testing Overview

### Testing Strategy

The Project Management Dashboard implements a comprehensive testing strategy with the following layers:

- **Unit Tests**: Testing individual functions and components
- **Integration Tests**: Testing API endpoints and component interactions
- **End-to-End Tests**: Testing complete user workflows (planned)
- **Performance Tests**: Testing application performance (planned)

### Testing Stack

#### Backend Testing
- **Jest**: Test runner and assertion library
- **Supertest**: HTTP assertion library for API testing
- **Prisma**: Database testing with test database
- **TypeScript**: Type-safe testing

#### Frontend Testing
- **Jest**: Test runner and assertion library
- **React Testing Library**: Component testing utilities
- **MSW (Mock Service Worker)**: API mocking
- **TypeScript**: Type-safe testing

## Backend Testing

### Test Structure

```
backend/
├── tests/
│   ├── setup.ts                 # Test setup and utilities
│   ├── auth.test.ts            # Authentication tests
│   ├── projects.test.ts        # Project management tests
│   ├── tasks.test.ts           # Task management tests
│   ├── timeEntries.test.ts     # Time tracking tests
│   ├── users.test.ts           # User management tests
│   ├── notifications.test.ts   # Notification tests
│   ├── analytics.test.ts       # Analytics tests
│   ├── chat.test.ts            # Chat system tests
│   └── middleware.test.ts      # Middleware tests
```

### Test Categories

#### 1. Authentication Tests (`auth.test.ts`)

**Coverage:**
- User registration
- User login
- Token validation
- Password hashing
- Error handling

**Key Test Cases:**
```typescript
describe('POST /api/auth/register', () => {
  it('should register a new user successfully');
  it('should return 400 for invalid email format');
  it('should return 400 for weak password');
  it('should return 409 for duplicate email');
});

describe('POST /api/auth/login', () => {
  it('should login user successfully with valid credentials');
  it('should return 401 for invalid credentials');
  it('should return 401 for non-existent user');
});
```

#### 2. Project Management Tests (`projects.test.ts`)

**Coverage:**
- Project CRUD operations
- Project member management
- Role-based access control
- Project statistics

**Key Test Cases:**
```typescript
describe('POST /api/projects', () => {
  it('should create a new project successfully (Admin)');
  it('should return 403 for member trying to create project');
  it('should return 400 for invalid project data');
});

describe('GET /api/projects', () => {
  it('should return all projects for admin');
  it('should filter projects by status');
  it('should return 401 for missing authentication');
});
```

#### 3. Task Management Tests (`tasks.test.ts`)

**Coverage:**
- Task CRUD operations
- Task assignment
- Task comments
- Work log entries
- Billable status

**Key Test Cases:**
```typescript
describe('POST /api/tasks', () => {
  it('should create a new task successfully');
  it('should handle billable status');
  it('should validate task data');
});

describe('PUT /api/tasks/:id', () => {
  it('should update task successfully');
  it('should handle status changes');
  it('should validate permissions');
});
```

#### 4. Time Tracking Tests (`timeEntries.test.ts`)

**Coverage:**
- Time entry CRUD operations
- Time summaries
- Billable tracking
- Project time allocation

#### 5. Notification Tests (`notifications.test.ts`)

**Coverage:**
- Notification creation
- Read/unread status
- Notification types
- Real-time delivery

#### 6. Analytics Tests (`analytics.test.ts`)

**Coverage:**
- Analytics data calculation
- Redis caching
- Cache invalidation
- Performance metrics

#### 7. Chat System Tests (`chat.test.ts`)

**Coverage:**
- Message sending/receiving
- Read receipts
- Project-specific rooms
- Real-time functionality

### Test Utilities

#### Database Setup
```typescript
// tests/setup.ts
export const createTestUser = async (userData: any = {}) => {
  return await prisma.user.create({
    data: {
      email: 'test@example.com',
      password: await hashPassword('password123'),
      firstName: 'Test',
      lastName: 'User',
      role: 'ADMIN',
      ...userData
    }
  });
};

export const cleanupTestData = async () => {
  await prisma.$transaction([
    prisma.message.deleteMany(),
    prisma.notification.deleteMany(),
    prisma.timeEntry.deleteMany(),
    prisma.comment.deleteMany(),
    prisma.task.deleteMany(),
    prisma.projectMember.deleteMany(),
    prisma.project.deleteMany(),
    prisma.user.deleteMany(),
  ]);
};
```

#### Authentication Helpers
```typescript
export const generateTestToken = (userId: string) => {
  return jwt.sign({ userId }, process.env.JWT_SECRET || 'test-secret', { expiresIn: '1h' });
};

export const createAuthenticatedRequest = (token: string) => {
  return request(app).set('Authorization', `Bearer ${token}`);
};
```

## Frontend Testing

### Test Structure

```
frontend/src/
├── tests/
│   ├── components/
│   │   ├── Layout.test.tsx
│   │   ├── ProjectCard.test.tsx
│   │   ├── TaskCard.test.tsx
│   │   ├── ProjectChat.test.tsx
│   │   └── NotificationBadge.test.tsx
│   ├── pages/
│   │   ├── Login.test.tsx
│   │   ├── Dashboard.test.tsx
│   │   ├── Projects.test.tsx
│   │   ├── Tasks.test.tsx
│   │   ├── Analytics.test.tsx
│   │   └── Notifications.test.tsx
│   ├── store/
│   │   ├── slices/
│   │   │   ├── authSlice.test.ts
│   │   │   ├── projectSlice.test.ts
│   │   │   └── taskSlice.test.ts
│   │   └── sagas/
│   │       ├── authSaga.test.ts
│   │       ├── projectSaga.test.ts
│   │       └── taskSaga.test.ts
│   └── utils/
│       ├── validation.test.ts
│       └── helpers.test.ts
```

### Test Categories

#### 1. Component Tests

**Layout Component Tests:**
```typescript
describe('Layout Component', () => {
  it('should render navigation items for admin user');
  it('should display notification badge with unread count');
  it('should handle mobile menu toggle');
  it('should have proper ARIA labels and roles');
});
```

**Project Chat Component Tests:**
```typescript
describe('ProjectChat Component', () => {
  it('should display messages correctly');
  it('should handle message sending');
  it('should show typing indicators');
  it('should display read receipts');
  it('should handle real-time updates');
});
```

#### 2. Page Tests

**Login Page Tests:**
```typescript
describe('Login Page', () => {
  it('should render login form with all required elements');
  it('should validate form inputs');
  it('should handle successful login');
  it('should display error messages');
  it('should handle loading states');
});
```

**Dashboard Page Tests:**
```typescript
describe('Dashboard Page', () => {
  it('should display welcome message');
  it('should show recent projects and tasks');
  it('should display quick stats');
  it('should handle navigation actions');
  it('should show role-based content');
});
```

#### 3. Redux Tests

**Slice Tests:**
```typescript
describe('authSlice', () => {
  it('should handle login request');
  it('should handle login success');
  it('should handle login failure');
  it('should handle logout');
});
```

**Saga Tests:**
```typescript
describe('authSaga', () => {
  it('should handle login flow');
  it('should handle API errors');
  it('should handle token refresh');
});
```

### Test Utilities

#### Mock Store Setup
```typescript
const createTestStore = (initialState = {}) => {
  return configureStore({
    reducer: {
      auth: authReducer,
      project: projectReducer,
      task: taskReducer,
    },
    preloadedState: {
      auth: {
        user: null,
        loading: false,
        error: null
      },
      ...initialState
    }
  });
};
```

#### Mock Data Creators
```typescript
export const createMockUser = (overrides = {}) => ({
  id: '1',
  email: 'test@example.com',
  firstName: 'Test',
  lastName: 'User',
  role: 'ADMIN',
  ...overrides,
});

export const createMockProject = (overrides = {}) => ({
  id: '1',
  name: 'Test Project',
  description: 'Test project description',
  status: 'IN_PROGRESS',
  progress: 50
  ...overrides,
});
```

## Test Configuration

### Backend Configuration

**Jest Configuration (package.json):**
```json
{
  "jest": {
    "preset": "ts-jest",
    "testEnvironment": "node",
    "roots": ["<rootDir>/src", "<rootDir>/tests"],
    "testMatch": ["**/__tests__/**/*.ts", "**/?(*.)+(spec|test).ts"],
    "transform": { "^.+\\.ts$": "ts-jest" },
    "collectCoverageFrom": [
      "src/**/*.ts",
      "!src/index.ts",
      "!src/types/**/*.ts"
    ],
    "coverageDirectory": "coverage",
    "coverageReporters": ["text", "lcov", "html"],
    "setupFilesAfterEnv": ["<rootDir>/tests/setup.ts"]
  }
}
```

**Test Environment Variables (.env.test):**
```env
TEST_DATABASE_URL="postgresql://test:test@localhost:5432/project_management_test"
JWT_SECRET="test-secret-key"
REDIS_URL="redis://localhost:6379"
```

### Frontend Configuration

**Jest Configuration (package.json):**
```json
{
  "jest": {
    "collectCoverageFrom": [
      "src/**/*.{ts,tsx}",
      "!src/index.tsx",
      "!src/reportWebVitals.ts",
      "!src/setupTests.ts"
    ],
    "coverageDirectory": "coverage",
    "coverageReporters": ["text", "lcov", "html"],
    "setupFilesAfterEnv": ["<rootDir>/src/setupTests.ts"],
    "testEnvironment": "jsdom",
    "testMatch": [
      "<rootDir>/src/**/__tests__/**/*.{ts,tsx}",
      "<rootDir>/src/**/*.{test,spec}.{ts,tsx}"
    ]
  }
}
```

## Running Tests

### Backend Tests

```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Run tests with coverage
npm run test:coverage

# Run tests in CI mode
npm run test:ci

# Run specific test file
npm test -- auth.test.ts

# Run tests matching pattern
npm test -- --testNamePattern="login"
```

### Frontend Tests

```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Run tests with coverage
npm run test:coverage

# Run tests in CI mode
npm run test:ci

# Run specific test file
npm test -- Login.test.tsx
```

### Database Setup for Testing

```bash
# Create test database
createdb project_management_test

# Run migrations
npm run db:migrate

# Seed test data
npm run db:seed
```

## Test Coverage

### Coverage Goals

- **Backend**: 90%+ coverage for all business logic
- **Frontend**: 80%+ coverage for components and utilities
- **Critical Paths**: 100% coverage for authentication and data operations

### Coverage Reports

**Backend Coverage:**
- Lines: 90%
- Functions: 95%
- Branches: 85%
- Statements: 90%

**Frontend Coverage:**
- Lines: 80%
- Functions: 85%
- Branches: 75%
- Statements: 80%

### Coverage Exclusions

**Backend:**
- `src/index.ts` - Server entry point
- `src/types/**/*.ts` - Type definitions
- `tests/**/*.ts` - Test files

**Frontend:**
- `src/index.tsx` - App entry point
- `src/reportWebVitals.ts` - Performance monitoring
- `src/setupTests.ts` - Test setup
- `**/*.d.ts` - Type definition files

## Best Practices

### Backend Testing Best Practices

1. **Database Isolation**
   - Use separate test database
   - Clean up data between tests
   - Use transactions for test data

2. **Authentication Testing**
   - Test all authentication scenarios
   - Verify token validation
   - Test role-based access control

3. **API Testing**
   - Test all HTTP methods
   - Verify response formats
   - Test error handling
   - Test validation rules

4. **Real-time Testing**
   - Mock Socket.io connections
   - Test event handling
   - Verify real-time updates

### Frontend Testing Best Practices

1. **Component Testing**
   - Test component rendering
   - Test user interactions
   - Test prop changes
   - Test error states

2. **Redux Testing**
   - Test action creators
   - Test reducers
   - Test selectors
   - Test sagas

3. **Integration Testing**
   - Test component interactions
   - Test API integration
   - Test routing
   - Test form submissions

4. **Accessibility Testing**
   - Test ARIA labels
   - Test keyboard navigation
   - Test screen reader compatibility

### General Best Practices

1. **Test Organization**
   - Group related tests
   - Use descriptive test names
   - Follow AAA pattern (Arrange, Act, Assert)

2. **Mocking**
   - Mock external dependencies
   - Use realistic mock data
   - Avoid over-mocking

3. **Performance**
   - Keep tests fast
   - Use efficient test data
   - Avoid unnecessary setup

4. **Maintenance**
   - Update tests with code changes
   - Remove obsolete tests
   - Keep test data current

## Continuous Integration

### GitHub Actions Workflow

```yaml
name: Tests

on: [push, pull_request]

jobs:
  backend-tests:
    runs-on: ubuntu-latest
    services:
      postgres:
        image: postgres:14
        env:
          POSTGRES_PASSWORD: test
        options: >-
          --health-cmd pg_isready
          --health-interval 10s
          --health-timeout 5s
          --health-retries 5
      redis:
        image: redis:alpine
        options: >-
          --health-cmd "redis-cli ping"
          --health-interval 10s
          --health-timeout 5s
          --health-retries 5

    steps:
    - uses: actions/checkout@v3
    - uses: actions/setup-node@v3
      with:
        node-version: '18'
        cache: 'npm'
        cache-dependency-path: backend/package-lock.json

    - name: Install dependencies
      run: |
        cd backend
        npm ci

    - name: Setup database
      run: |
        cd backend
        npm run db:push

    - name: Run tests
      run: |
        cd backend
        npm run test:ci

    - name: Upload coverage
      uses: codecov/codecov-action@v3
      with:
        file: backend/coverage/lcov.info

  frontend-tests:
    runs-on: ubuntu-latest
    steps:
    - uses: actions/checkout@v3
    - uses: actions/setup-node@v3
      with:
        node-version: '18'
        cache: 'npm'
        cache-dependency-path: frontend/package-lock.json

    - name: Install dependencies
      run: |
        cd frontend
        npm ci

    - name: Run tests
      run: |
        cd frontend
        npm run test:ci

    - name: Upload coverage
      uses: codecov/codecov-action@v3
      with:
        file: frontend/coverage/lcov.info
```

### Pre-commit Hooks

```json
{
  "husky": {
    "hooks": {
      "pre-commit": "lint-staged",
      "pre-push": "npm run test:ci"
    }
  },
  "lint-staged": {
    "*.{ts,tsx}": [
      "eslint --fix",
      "npm test -- --findRelatedTests"
    ]
  }
}
```

## Test Data Management

### Seed Data

**Backend Test Data:**
```typescript
// tests/seedData.ts
export const seedTestData = async () => {
  const adminUser = await createTestUser({
    email: 'admin@test.com',
    role: 'ADMIN'
  });

  const project = await createTestProject({
    name: 'Test Project',
    createdBy: adminUser.id
  });

  return { adminUser, project };
};
```

**Frontend Mock Data:**
```typescript
// src/tests/mockData.ts
export const mockUsers = [
  {
    id: '1',
    email: 'admin@example.com',
    firstName: 'Admin',
    lastName: 'User',
    role: 'ADMIN'
  }
];

export const mockProjects = [
  {
    id: '1',
    name: 'Test Project',
    description: 'Test project description',
    status: 'IN_PROGRESS',
    progress: 50
  }
];
```

## Troubleshooting

### Common Issues

1. **Database Connection Issues**
   - Verify test database exists
   - Check environment variables
   - Ensure database is accessible

2. **Test Timeout Issues**
   - Increase Jest timeout
   - Check for hanging promises
   - Verify async operations complete

3. **Mock Issues**
   - Check mock implementations
   - Verify mock data structure
   - Ensure mocks are properly reset

4. **Coverage Issues**
   - Check coverage exclusions
   - Verify test file structure
   - Ensure all code paths are tested

### Debugging Tests

```bash
# Run tests with verbose output
npm test -- --verbose

# Run tests with debug logging
DEBUG=* npm test

# Run specific test with debugging
npm test -- --testNamePattern="login" --verbose
```

---

This testing documentation provides a comprehensive guide for maintaining and extending the test suite for the Project Management Dashboard. Regular updates to this documentation should be made as new features are added and testing strategies evolve. 