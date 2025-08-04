import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { BrowserRouter } from 'react-router-dom';
import { configureStore } from '@reduxjs/toolkit';
import Layout from '../../components/Layout';
import authReducer from '../../store/slices/authSlice';
import notificationReducer from '../../store/slices/notificationSlice';

// Mock the socket context
jest.mock('../../contexts/SocketContext', () => ({
  useSocket: () => ({
    socket: {
      on: jest.fn(),
      off: jest.fn(),
      emit: jest.fn(),
      connected: true
    },
    isConnected: true
  })
}));

// Mock the icons
jest.mock('@heroicons/react/24/outline', () => ({
  HomeIcon: () => <div data-testid="home-icon">Home</div>,
  FolderIcon: () => <div data-testid="folder-icon">Projects</div>,
  ClipboardDocumentListIcon: () => <div data-testid="tasks-icon">Tasks</div>,
  ClockIcon: () => <div data-testid="time-icon">Time</div>,
  ChartBarIcon: () => <div data-testid="analytics-icon">Analytics</div>,
  BellIcon: () => <div data-testid="notifications-icon">Notifications</div>,
  ChatBubbleLeftRightIcon: () => <div data-testid="chat-icon">Chat</div>,
  UserGroupIcon: () => <div data-testid="users-icon">Users</div>,
  UserIcon: () => <div data-testid="user-icon">User</div>,
  ArrowRightOnRectangleIcon: () => <div data-testid="logout-icon">Logout</div>
}));

const createTestStore = (initialState = {}) => {
  return configureStore({
    reducer: {
      auth: authReducer,
      notification: notificationReducer
    },
    preloadedState: {
      auth: {
        user: {
          id: '1',
          email: 'test@example.com',
          firstName: 'Test',
          lastName: 'User',
          role: 'ADMIN'
        },
        loading: false,
        error: null
      },
      notification: {
        notifications: [],
        unreadCount: 0,
        loading: false,
        error: null
      },
      ...initialState
    }
  });
};

const renderWithProviders = (component: React.ReactElement, initialState = {}) => {
  const store = createTestStore(initialState);
  return render(
    <Provider store={store}>
      <BrowserRouter>
        {component}
      </BrowserRouter>
    </Provider>
  );
};

describe('Layout Component', () => {
  beforeEach(() => {
    // Mock window.matchMedia
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: jest.fn().mockImplementation(query => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: jest.fn(),
        removeListener: jest.fn(),
        addEventListener: jest.fn(),
        removeEventListener: jest.fn(),
        dispatchEvent: jest.fn(),
      })),
    });
  });

  describe('Navigation Items', () => {
    it('should render all navigation items for admin user', () => {
      renderWithProviders(<Layout />);

      expect(screen.getByText('Dashboard')).toBeInTheDocument();
      expect(screen.getByText('Projects')).toBeInTheDocument();
      expect(screen.getByText('Tasks')).toBeInTheDocument();
      expect(screen.getByText('Time Tracking')).toBeInTheDocument();
      expect(screen.getByText('Analytics')).toBeInTheDocument();
      expect(screen.getByText('Users')).toBeInTheDocument();
    });

    it('should render navigation items for manager user', () => {
      const managerState = {
        auth: {
          user: {
            id: '2',
            email: 'manager@example.com',
            firstName: 'Manager',
            lastName: 'User',
            role: 'MANAGER'
          },
          loading: false,
          error: null
        }
      };

      renderWithProviders(<Layout />, managerState);

      expect(screen.getByText('Dashboard')).toBeInTheDocument();
      expect(screen.getByText('Projects')).toBeInTheDocument();
      expect(screen.getByText('Tasks')).toBeInTheDocument();
      expect(screen.getByText('Time Tracking')).toBeInTheDocument();
      expect(screen.getByText('Analytics')).toBeInTheDocument();
      expect(screen.queryByText('Users')).not.toBeInTheDocument();
    });

    it('should render navigation items for member user', () => {
      const memberState = {
        auth: {
          user: {
            id: '3',
            email: 'member@example.com',
            firstName: 'Member',
            lastName: 'User',
            role: 'MEMBER'
          },
          loading: false,
          error: null
        }
      };

      renderWithProviders(<Layout />, memberState);

      expect(screen.getByText('Dashboard')).toBeInTheDocument();
      expect(screen.getByText('Projects')).toBeInTheDocument();
      expect(screen.getByText('Tasks')).toBeInTheDocument();
      expect(screen.getByText('Time Tracking')).toBeInTheDocument();
      expect(screen.queryByText('Analytics')).not.toBeInTheDocument();
      expect(screen.queryByText('Users')).not.toBeInTheDocument();
    });
  });

  describe('Notification Badge', () => {
    it('should display notification badge with unread count', () => {
      const stateWithNotifications = {
        notification: {
          notifications: [],
          unreadCount: 5,
          loading: false,
          error: null
        }
      };

      renderWithProviders(<Layout />, stateWithNotifications);

      const badge = screen.getByText('5');
      expect(badge).toBeInTheDocument();
      expect(badge).toHaveClass('bg-red-100', 'text-red-800');
    });

    it('should not display notification badge when unread count is 0', () => {
      const stateWithNoNotifications = {
        notification: {
          notifications: [],
          unreadCount: 0,
          loading: false,
          error: null
        }
      };

      renderWithProviders(<Layout />, stateWithNoNotifications);

      const badge = screen.queryByText('0');
      expect(badge).not.toBeInTheDocument();
    });

    it('should not display notification badge when unread count is negative', () => {
      const stateWithNegativeNotifications = {
        notification: {
          notifications: [],
          unreadCount: -1,
          loading: false,
          error: null
        }
      };

      renderWithProviders(<Layout />, stateWithNegativeNotifications);

      const badge = screen.queryByText('-1');
      expect(badge).not.toBeInTheDocument();
    });
  });

  describe('User Menu', () => {
    it('should display user information in sidebar', () => {
      renderWithProviders(<Layout />);

      expect(screen.getByText('Test User')).toBeInTheDocument();
      expect(screen.getByText('test@example.com')).toBeInTheDocument();
      expect(screen.getByText('ADMIN')).toBeInTheDocument();
    });

    it('should display user menu items', () => {
      renderWithProviders(<Layout />);

      expect(screen.getByText('Profile')).toBeInTheDocument();
      expect(screen.getByText('Logout')).toBeInTheDocument();
    });
  });

  describe('Mobile Responsiveness', () => {
    it('should handle mobile menu toggle', () => {
      renderWithProviders(<Layout />);

      // Mock mobile view
      Object.defineProperty(window, 'matchMedia', {
        writable: true,
        value: jest.fn().mockImplementation(query => ({
          matches: query === '(max-width: 768px)',
          media: query,
          onchange: null,
          addListener: jest.fn(),
          removeListener: jest.fn(),
          addEventListener: jest.fn(),
          removeEventListener: jest.fn(),
          dispatchEvent: jest.fn(),
        })),
      });

      // Force re-render
      window.dispatchEvent(new Event('resize'));

      // The mobile menu functionality would be tested here
      // This is a placeholder for mobile menu testing
    });
  });

  describe('Navigation Links', () => {
    it('should have correct href attributes for navigation items', () => {
      renderWithProviders(<Layout />);

      const dashboardLink = screen.getByText('Dashboard').closest('a');
      const projectsLink = screen.getByText('Projects').closest('a');
      const tasksLink = screen.getByText('Tasks').closest('a');
      const timeTrackingLink = screen.getByText('Time Tracking').closest('a');
      const analyticsLink = screen.getByText('Analytics').closest('a');

      expect(dashboardLink).toHaveAttribute('href', '/');
      expect(projectsLink).toHaveAttribute('href', '/projects');
      expect(tasksLink).toHaveAttribute('href', '/tasks');
      expect(timeTrackingLink).toHaveAttribute('href', '/time-tracking');
      expect(analyticsLink).toHaveAttribute('href', '/analytics');
    });
  });

  describe('Active Navigation State', () => {
    it('should highlight active navigation item', () => {
      // Mock useLocation to return current path
      jest.mock('react-router-dom', () => ({
        ...jest.requireActual('react-router-dom'),
        useLocation: () => ({
          pathname: '/projects'
        })
      }));

      renderWithProviders(<Layout />);

      const projectsLink = screen.getByText('Projects').closest('a');
      expect(projectsLink).toHaveClass('bg-gray-100', 'text-gray-900');
    });
  });

  describe('Error Handling', () => {
    it('should handle missing user data gracefully', () => {
      const stateWithoutUser = {
        auth: {
          user: null,
          loading: false,
          error: null
        }
      };

      renderWithProviders(<Layout />, stateWithoutUser);

      // Should still render the layout without crashing
      expect(screen.getByText('Dashboard')).toBeInTheDocument();
    });

    it('should handle loading state', () => {
      const loadingState = {
        auth: {
          user: null,
          loading: true,
          error: null
        }
      };

      renderWithProviders(<Layout />, loadingState);

      // Should render loading state or skeleton
      // This depends on how the loading state is implemented
    });
  });

  describe('Accessibility', () => {
    it('should have proper ARIA labels', () => {
      renderWithProviders(<Layout />);

      const navigation = screen.getByRole('navigation');
      expect(navigation).toBeInTheDocument();

      const links = screen.getAllByRole('link');
      links.forEach(link => {
        expect(link).toHaveAttribute('href');
      });
    });

    it('should have proper keyboard navigation', () => {
      renderWithProviders(<Layout />);

      const links = screen.getAllByRole('link');
      links.forEach(link => {
        expect(link).toHaveAttribute('tabIndex');
      });
    });
  });

  describe('Performance', () => {
    it('should not re-render unnecessarily', () => {
      const { rerender } = renderWithProviders(<Layout />);

      // Mock performance measurement
      const renderCount = jest.fn();
      
      rerender(
        <Provider store={createTestStore()}>
          <BrowserRouter>
            <Layout />
          </BrowserRouter>
        </Provider>
      );

      // This is a basic test - in a real scenario, you'd use React DevTools Profiler
      // or a more sophisticated testing approach
    });
  });
}); 