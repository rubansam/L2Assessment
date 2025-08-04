import React from 'react';
import { render, screen } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import ProtectedRoute from '../../components/ProtectedRoute';
import { createMockUser } from '../../setupTests';

// Mock the store
const createMockStore = (initialState = {}) => {
  return configureStore({
    reducer: {
      auth: (state = initialState.auth || { user: null, isAuthenticated: false }, action: any) => state,
    },
    preloadedState: initialState,
  });
};

const renderWithProviders = (component: React.ReactElement, initialState = {}) => {
  const store = createMockStore(initialState);
  return render(
    <Provider store={store}>
      <BrowserRouter>
        {component}
      </BrowserRouter>
    </Provider>
  );
};

describe('ProtectedRoute Component', () => {
  const TestComponent = () => <div>Protected Content</div>;

  it('should render protected content when user is authenticated', () => {
    const mockUser = createMockUser({ role: 'ADMIN' });
    const initialState = {
      auth: {
        user: mockUser,
        isAuthenticated: true,
        token: 'mock-token'
      }
    };

    renderWithProviders(
      <ProtectedRoute>
        <TestComponent />
      </ProtectedRoute>,
      initialState
    );

    expect(screen.getByText('Protected Content')).toBeInTheDocument();
  });

  it('should redirect to login when user is not authenticated', () => {
    const initialState = {
      auth: {
        user: null,
        isAuthenticated: false,
        token: null
      }
    };

    renderWithProviders(
      <ProtectedRoute>
        <TestComponent />
      </ProtectedRoute>,
      initialState
    );

    // Should not render protected content
    expect(screen.queryByText('Protected Content')).not.toBeInTheDocument();
  });

  it('should render protected content for ADMIN role', () => {
    const mockUser = createMockUser({ role: 'ADMIN' });
    const initialState = {
      auth: {
        user: mockUser,
        isAuthenticated: true,
        token: 'mock-token'
      }
    };

    renderWithProviders(
      <ProtectedRoute requiredRole="ADMIN">
        <TestComponent />
      </ProtectedRoute>,
      initialState
    );

    expect(screen.getByText('Protected Content')).toBeInTheDocument();
  });

  it('should render protected content for MANAGER role when ADMIN is required', () => {
    const mockUser = createMockUser({ role: 'MANAGER' });
    const initialState = {
      auth: {
        user: mockUser,
        isAuthenticated: true,
        token: 'mock-token'
      }
    };

    renderWithProviders(
      <ProtectedRoute requiredRole="ADMIN">
        <TestComponent />
      </ProtectedRoute>,
      initialState
    );

    expect(screen.getByText('Protected Content')).toBeInTheDocument();
  });

  it('should render protected content for MEMBER role when ADMIN is required', () => {
    const mockUser = createMockUser({ role: 'MEMBER' });
    const initialState = {
      auth: {
        user: mockUser,
        isAuthenticated: true,
        token: 'mock-token'
      }
    };

    renderWithProviders(
      <ProtectedRoute requiredRole="ADMIN">
        <TestComponent />
      </ProtectedRoute>,
      initialState
    );

    expect(screen.getByText('Protected Content')).toBeInTheDocument();
  });

  it('should render protected content for MANAGER role when MANAGER is required', () => {
    const mockUser = createMockUser({ role: 'MANAGER' });
    const initialState = {
      auth: {
        user: mockUser,
        isAuthenticated: true,
        token: 'mock-token'
      }
    };

    renderWithProviders(
      <ProtectedRoute requiredRole="MANAGER">
        <TestComponent />
      </ProtectedRoute>,
      initialState
    );

    expect(screen.getByText('Protected Content')).toBeInTheDocument();
  });

  it('should render protected content for ADMIN role when MANAGER is required', () => {
    const mockUser = createMockUser({ role: 'ADMIN' });
    const initialState = {
      auth: {
        user: mockUser,
        isAuthenticated: true,
        token: 'mock-token'
      }
    };

    renderWithProviders(
      <ProtectedRoute requiredRole="MANAGER">
        <TestComponent />
      </ProtectedRoute>,
      initialState
    );

    expect(screen.getByText('Protected Content')).toBeInTheDocument();
  });

  it('should not render protected content for MEMBER role when MANAGER is required', () => {
    const mockUser = createMockUser({ role: 'MEMBER' });
    const initialState = {
      auth: {
        user: mockUser,
        isAuthenticated: true,
        token: 'mock-token'
      }
    };

    renderWithProviders(
      <ProtectedRoute requiredRole="MANAGER">
        <TestComponent />
      </ProtectedRoute>,
      initialState
    );

    expect(screen.queryByText('Protected Content')).not.toBeInTheDocument();
  });

  it('should render protected content for any role when no role is required', () => {
    const mockUser = createMockUser({ role: 'MEMBER' });
    const initialState = {
      auth: {
        user: mockUser,
        isAuthenticated: true,
        token: 'mock-token'
      }
    };

    renderWithProviders(
      <ProtectedRoute>
        <TestComponent />
      </ProtectedRoute>,
      initialState
    );

    expect(screen.getByText('Protected Content')).toBeInTheDocument();
  });
}); 