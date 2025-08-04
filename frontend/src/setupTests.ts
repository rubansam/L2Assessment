// jest-dom adds custom jest matchers for asserting on DOM nodes.
// allows you to do things like:
// expect(element).toHaveTextContent(/react/i)
// learn more: https://github.com/testing-library/jest-dom
import '@testing-library/jest-dom';

// Mock window.matchMedia
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: jest.fn().mockImplementation(query => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: jest.fn(), // deprecated
    removeListener: jest.fn(), // deprecated
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
    dispatchEvent: jest.fn(),
  })),
});

// Mock IntersectionObserver
global.IntersectionObserver = class IntersectionObserver {
  constructor() {}
  disconnect() {}
  observe() {}
  unobserve() {}
};

// Mock ResizeObserver
global.ResizeObserver = class ResizeObserver {
  constructor() {}
  disconnect() {}
  observe() {}
  unobserve() {}
};

// Mock localStorage
const localStorageMock = {
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
  clear: jest.fn(),
};
global.localStorage = localStorageMock;

// Mock sessionStorage
const sessionStorageMock = {
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
  clear: jest.fn(),
};
global.sessionStorage = sessionStorageMock;

// Mock fetch
global.fetch = jest.fn();

// Mock Socket.io
jest.mock('socket.io-client', () => ({
  io: jest.fn(() => ({
    on: jest.fn(),
    off: jest.fn(),
    emit: jest.fn(),
    connect: jest.fn(),
    disconnect: jest.fn(),
    connected: true,
  })),
}));

// Mock React Router
jest.mock('react-router-dom', () => ({
  ...jest.requireActual('react-router-dom'),
  useNavigate: () => jest.fn(),
  useLocation: () => ({ pathname: '/' }),
  useParams: () => ({}),
}));

// Mock Redux hooks
jest.mock('react-redux', () => ({
  ...jest.requireActual('react-redux'),
  useDispatch: () => jest.fn(),
  useSelector: jest.fn(),
}));

// Mock React Hook Form
jest.mock('react-hook-form', () => ({
  ...jest.requireActual('react-hook-form'),
  useForm: () => ({
    register: jest.fn(),
    handleSubmit: jest.fn(),
    formState: { errors: {} },
    watch: jest.fn(),
    setValue: jest.fn(),
    getValues: jest.fn(),
    reset: jest.fn(),
  }),
}));

// Mock Framer Motion
jest.mock('framer-motion', () => ({
  motion: {
    div: ({ children, ...props }: any) => {
      const React = require('react');
      return React.createElement('div', props, children);
    },
    button: ({ children, ...props }: any) => {
      const React = require('react');
      return React.createElement('button', props, children);
    },
    span: ({ children, ...props }: any) => {
      const React = require('react');
      return React.createElement('span', props, children);
    },
  },
  AnimatePresence: ({ children }: any) => children,
}));

// Mock Recharts
jest.mock('recharts', () => ({
  LineChart: ({ children }: any) => {
    const React = require('react');
    return React.createElement('div', { 'data-testid': 'line-chart' }, children);
  },
  BarChart: ({ children }: any) => {
    const React = require('react');
    return React.createElement('div', { 'data-testid': 'bar-chart' }, children);
  },
  PieChart: ({ children }: any) => {
    const React = require('react');
    return React.createElement('div', { 'data-testid': 'pie-chart' }, children);
  },
  AreaChart: ({ children }: any) => {
    const React = require('react');
    return React.createElement('div', { 'data-testid': 'area-chart' }, children);
  },
  Line: () => {
    const React = require('react');
    return React.createElement('div', { 'data-testid': 'line' });
  },
  Bar: () => {
    const React = require('react');
    return React.createElement('div', { 'data-testid': 'bar' });
  },
  Pie: () => {
    const React = require('react');
    return React.createElement('div', { 'data-testid': 'pie' });
  },
  Area: () => {
    const React = require('react');
    return React.createElement('div', { 'data-testid': 'area' });
  },
  XAxis: () => {
    const React = require('react');
    return React.createElement('div', { 'data-testid': 'x-axis' });
  },
  YAxis: () => {
    const React = require('react');
    return React.createElement('div', { 'data-testid': 'y-axis' });
  },
  CartesianGrid: () => {
    const React = require('react');
    return React.createElement('div', { 'data-testid': 'cartesian-grid' });
  },
  Tooltip: () => {
    const React = require('react');
    return React.createElement('div', { 'data-testid': 'tooltip' });
  },
  Legend: () => {
    const React = require('react');
    return React.createElement('div', { 'data-testid': 'legend' });
  },
  ResponsiveContainer: ({ children }: any) => {
    const React = require('react');
    return React.createElement('div', { 'data-testid': 'responsive-container' }, children);
  },
}));

// Mock Heroicons
jest.mock('@heroicons/react/24/outline', () => ({
  HomeIcon: () => {
    const React = require('react');
    return React.createElement('div', { 'data-testid': 'home-icon' }, 'Home');
  },
  FolderIcon: () => {
    const React = require('react');
    return React.createElement('div', { 'data-testid': 'folder-icon' }, 'Projects');
  },
  ClipboardDocumentListIcon: () => {
    const React = require('react');
    return React.createElement('div', { 'data-testid': 'tasks-icon' }, 'Tasks');
  },
  ClockIcon: () => {
    const React = require('react');
    return React.createElement('div', { 'data-testid': 'time-icon' }, 'Time');
  },
  ChartBarIcon: () => {
    const React = require('react');
    return React.createElement('div', { 'data-testid': 'analytics-icon' }, 'Analytics');
  },
  BellIcon: () => {
    const React = require('react');
    return React.createElement('div', { 'data-testid': 'notifications-icon' }, 'Notifications');
  },
  ChatBubbleLeftRightIcon: () => {
    const React = require('react');
    return React.createElement('div', { 'data-testid': 'chat-icon' }, 'Chat');
  },
  UserGroupIcon: () => {
    const React = require('react');
    return React.createElement('div', { 'data-testid': 'users-icon' }, 'Users');
  },
  UserIcon: () => {
    const React = require('react');
    return React.createElement('div', { 'data-testid': 'user-icon' }, 'User');
  },
  ArrowRightOnRectangleIcon: () => {
    const React = require('react');
    return React.createElement('div', { 'data-testid': 'logout-icon' }, 'Logout');
  },
  PlusIcon: () => {
    const React = require('react');
    return React.createElement('div', { 'data-testid': 'plus-icon' }, 'Plus');
  },
  PencilIcon: () => {
    const React = require('react');
    return React.createElement('div', { 'data-testid': 'pencil-icon' }, 'Edit');
  },
  TrashIcon: () => {
    const React = require('react');
    return React.createElement('div', { 'data-testid': 'trash-icon' }, 'Delete');
  },
  EyeIcon: () => {
    const React = require('react');
    return React.createElement('div', { 'data-testid': 'eye-icon' }, 'View');
  },
  XMarkIcon: () => {
    const React = require('react');
    return React.createElement('div', { 'data-testid': 'x-mark-icon' }, 'Close');
  },
  CheckIcon: () => {
    const React = require('react');
    return React.createElement('div', { 'data-testid': 'check-icon' }, 'Check');
  },
  ExclamationTriangleIcon: () => {
    const React = require('react');
    return React.createElement('div', { 'data-testid': 'warning-icon' }, 'Warning');
  },
  InformationCircleIcon: () => {
    const React = require('react');
    return React.createElement('div', { 'data-testid': 'info-icon' }, 'Info');
  },
  CheckCircleIcon: () => {
    const React = require('react');
    return React.createElement('div', { 'data-testid': 'success-icon' }, 'Success');
  },
  XCircleIcon: () => {
    const React = require('react');
    return React.createElement('div', { 'data-testid': 'error-icon' }, 'Error');
  },
}));

// Test utilities
export const mockReduxState = (state: any) => {
  const { useSelector } = require('react-redux');
  useSelector.mockImplementation((selector: any) => selector(state));
};

export const mockReduxDispatch = () => {
  const { useDispatch } = require('react-redux');
  const mockDispatch = jest.fn();
  useDispatch.mockReturnValue(mockDispatch);
  return mockDispatch;
};

export const mockApiResponse = (api: any, method: string, response: any) => {
  api[method].mockResolvedValue(response);
};

export const mockApiError = (api: any, method: string, error: any) => {
  api[method].mockRejectedValue(error);
};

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
  progress: 50,
  startDate: '2024-01-01',
  endDate: '2024-12-31',
  createdBy: '1',
  ...overrides,
});

export const createMockTask = (overrides = {}) => ({
  id: '1',
  title: 'Test Task',
  description: 'Test task description',
  status: 'TODO',
  priority: 'HIGH',
  estimatedHours: 8,
  projectId: '1',
  assignedTo: '1',
  createdBy: '1',
  billable: true,
  ...overrides,
});

export const createMockTimeEntry = (overrides = {}) => ({
  id: '1',
  hours: 4,
  description: 'Test time entry',
  date: '2024-01-01',
  taskId: '1',
  userId: '1',
  billable: true,
  ...overrides,
});

export const createMockNotification = (overrides = {}) => ({
  id: '1',
  type: 'TASK_ASSIGNED',
  title: 'Test Notification',
  message: 'Test notification message',
  userId: '1',
  read: false,
  createdAt: '2024-01-01T00:00:00Z',
  ...overrides,
});

export const createMockMessage = (overrides = {}) => ({
  id: '1',
  content: 'Test message content',
  projectId: '1',
  senderId: '1',
  sender: {
    id: '1',
    firstName: 'Test',
    lastName: 'User',
  },
  readBy: [],
  createdAt: '2024-01-01T00:00:00Z',
  ...overrides,
});

// Custom matchers
expect.extend({
  toHaveClass(received, className) {
    const pass = received.classList.contains(className);
    if (pass) {
      return {
        message: () => `expected element not to have class "${className}"`,
        pass: true,
      };
    } else {
      return {
        message: () => `expected element to have class "${className}"`,
        pass: false,
      };
    }
  },
});

// Global test cleanup
afterEach(() => {
  jest.clearAllMocks();
  localStorageMock.clear();
  sessionStorageMock.clear();
}); 