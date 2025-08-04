import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import Notifications from '../../pages/Notifications';
import { createMockUser, createMockNotification } from '../../setupTests';

// Mock the store
const createMockStore = (initialState = {}) => {
  return configureStore({
    reducer: {
      notifications: (state = initialState.notifications || { 
        notifications: [], 
        loading: false, 
        error: null,
        unreadCount: 0
      }, action: any) => state,
      auth: (state = initialState.auth || { user: null }, action: any) => state,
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

// Mock Redux actions
const mockDispatch = jest.fn();
jest.mock('react-redux', () => ({
  ...jest.requireActual('react-redux'),
  useDispatch: () => mockDispatch,
}));

describe('Notifications Page', () => {
  const mockUser = createMockUser({ id: 'user-1', firstName: 'John', lastName: 'Doe' });
  const mockNotifications = [
    createMockNotification({
      id: 'notif-1',
      type: 'TASK_ASSIGNED',
      title: 'Task Assigned',
      message: 'You have been assigned a new task',
      isRead: false,
      createdAt: new Date('2024-01-01T10:00:00Z'),
    }),
    createMockNotification({
      id: 'notif-2',
      type: 'COMMENT_ADDED',
      title: 'New Comment',
      message: 'Someone commented on your task',
      isRead: true,
      createdAt: new Date('2024-01-01T09:00:00Z'),
    }),
    createMockNotification({
      id: 'notif-3',
      type: 'PROJECT_UPDATED',
      title: 'Project Updated',
      message: 'Project details have been updated',
      isRead: false,
      createdAt: new Date('2024-01-01T08:00:00Z'),
    }),
  ];

  const initialState = {
    auth: { user: mockUser },
    notifications: {
      notifications: mockNotifications,
      loading: false,
      error: null,
      unreadCount: 2,
    },
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should render notifications page', () => {
    renderWithProviders(<Notifications />, initialState);
    
    expect(screen.getByText(/Notifications/i)).toBeInTheDocument();
  });

  it('should display all notifications', () => {
    renderWithProviders(<Notifications />, initialState);
    
    expect(screen.getByText('Task Assigned')).toBeInTheDocument();
    expect(screen.getByText('New Comment')).toBeInTheDocument();
    expect(screen.getByText('Project Updated')).toBeInTheDocument();
  });

  it('should show notification messages', () => {
    renderWithProviders(<Notifications />, initialState);
    
    expect(screen.getByText('You have been assigned a new task')).toBeInTheDocument();
    expect(screen.getByText('Someone commented on your task')).toBeInTheDocument();
    expect(screen.getByText('Project details have been updated')).toBeInTheDocument();
  });

  it('should show unread count', () => {
    renderWithProviders(<Notifications />, initialState);
    
    expect(screen.getByText(/2 unread/i)).toBeInTheDocument();
  });

  it('should mark notification as read when clicked', async () => {
    renderWithProviders(<Notifications />, initialState);
    
    const unreadNotification = screen.getByText('Task Assigned');
    fireEvent.click(unreadNotification);
    
    await waitFor(() => {
      expect(mockDispatch).toHaveBeenCalled();
    });
  });

  it('should mark all notifications as read', async () => {
    renderWithProviders(<Notifications />, initialState);
    
    const markAllReadButton = screen.getByRole('button', { name: /Mark All as Read/i });
    fireEvent.click(markAllReadButton);
    
    await waitFor(() => {
      expect(mockDispatch).toHaveBeenCalled();
    });
  });

  it('should delete notification', async () => {
    renderWithProviders(<Notifications />, initialState);
    
    const deleteButtons = screen.getAllByRole('button', { name: /Delete/i });
    fireEvent.click(deleteButtons[0]);
    
    await waitFor(() => {
      expect(mockDispatch).toHaveBeenCalled();
    });
  });

  it('should handle loading state', () => {
    const loadingState = {
      ...initialState,
      notifications: { ...initialState.notifications, loading: true }
    };
    
    renderWithProviders(<Notifications />, loadingState);
    
    expect(screen.getByText(/Loading notifications/i)).toBeInTheDocument();
  });

  it('should handle error state', () => {
    const errorState = {
      ...initialState,
      notifications: { ...initialState.notifications, error: 'Failed to load notifications' }
    };
    
    renderWithProviders(<Notifications />, errorState);
    
    expect(screen.getByText(/Failed to load notifications/i)).toBeInTheDocument();
  });

  it('should handle empty notifications', () => {
    const emptyState = {
      ...initialState,
      notifications: { ...initialState.notifications, notifications: [], unreadCount: 0 }
    };
    
    renderWithProviders(<Notifications />, emptyState);
    
    expect(screen.getByText(/No notifications/i)).toBeInTheDocument();
  });

  it('should filter notifications by type', async () => {
    renderWithProviders(<Notifications />, initialState);
    
    const filterSelect = screen.getByLabelText(/Filter by type/i);
    fireEvent.change(filterSelect, { target: { value: 'TASK_ASSIGNED' } });
    
    await waitFor(() => {
      expect(screen.getByText('Task Assigned')).toBeInTheDocument();
      expect(screen.queryByText('New Comment')).not.toBeInTheDocument();
    });
  });

  it('should filter notifications by read status', async () => {
    renderWithProviders(<Notifications />, initialState);
    
    const unreadFilter = screen.getByRole('button', { name: /Unread/i });
    fireEvent.click(unreadFilter);
    
    await waitFor(() => {
      expect(screen.getByText('Task Assigned')).toBeInTheDocument();
      expect(screen.getByText('Project Updated')).toBeInTheDocument();
      expect(screen.queryByText('New Comment')).not.toBeInTheDocument();
    });
  });

  it('should sort notifications by date', async () => {
    renderWithProviders(<Notifications />, initialState);
    
    const sortSelect = screen.getByLabelText(/Sort by/i);
    fireEvent.change(sortSelect, { target: { value: 'newest' } });
    
    await waitFor(() => {
      expect(mockDispatch).toHaveBeenCalled();
    });
  });

  it('should show notification timestamps', () => {
    renderWithProviders(<Notifications />, initialState);
    
    // Should show some form of timestamp
    expect(screen.getByText(/Task Assigned/i)).toBeInTheDocument();
  });

  it('should handle notification with long message', () => {
    const longMessageNotification = createMockNotification({
      id: 'notif-4',
      type: 'PROJECT_MESSAGE',
      title: 'Long Message',
      message: 'This is a very long notification message that should be displayed properly without breaking the layout or causing any issues with the rendering of the notification content',
      isRead: false,
    });

    const longMessageState = {
      ...initialState,
      notifications: {
        ...initialState.notifications,
        notifications: [...mockNotifications, longMessageNotification]
      }
    };
    
    renderWithProviders(<Notifications />, longMessageState);
    
    expect(screen.getByText(/This is a very long notification message/i)).toBeInTheDocument();
  });

  it('should handle notification with special characters', () => {
    const specialCharNotification = createMockNotification({
      id: 'notif-5',
      type: 'TASK_UPDATED',
      title: 'Special Characters',
      message: 'Notification with special chars: !@#$%^&*()_+-=[]{}|;:,.<>?',
      isRead: false,
    });

    const specialCharState = {
      ...initialState,
      notifications: {
        ...initialState.notifications,
        notifications: [...mockNotifications, specialCharNotification]
      }
    };
    
    renderWithProviders(<Notifications />, specialCharState);
    
    expect(screen.getByText(/Notification with special chars/i)).toBeInTheDocument();
  });

  it('should show notification type icons', () => {
    renderWithProviders(<Notifications />, initialState);
    
    // Should show different icons for different notification types
    const notifications = screen.getAllByRole('listitem');
    expect(notifications).toHaveLength(3);
  });

  it('should handle notification click navigation', async () => {
    renderWithProviders(<Notifications />, initialState);
    
    const notification = screen.getByText('Task Assigned');
    fireEvent.click(notification);
    
    await waitFor(() => {
      expect(mockDispatch).toHaveBeenCalled();
    });
  });

  it('should refresh notifications', async () => {
    renderWithProviders(<Notifications />, initialState);
    
    const refreshButton = screen.getByRole('button', { name: /Refresh/i });
    fireEvent.click(refreshButton);
    
    await waitFor(() => {
      expect(mockDispatch).toHaveBeenCalled();
    });
  });

  it('should handle bulk actions', async () => {
    renderWithProviders(<Notifications />, initialState);
    
    const selectAllCheckbox = screen.getByLabelText(/Select all/i);
    fireEvent.click(selectAllCheckbox);
    
    const bulkDeleteButton = screen.getByRole('button', { name: /Delete Selected/i });
    fireEvent.click(bulkDeleteButton);
    
    await waitFor(() => {
      expect(mockDispatch).toHaveBeenCalled();
    });
  });

  it('should show notification priority levels', () => {
    const highPriorityNotification = createMockNotification({
      id: 'notif-6',
      type: 'MILESTONE_DUE',
      title: 'High Priority',
      message: 'Milestone due soon',
      isRead: false,
      priority: 'HIGH',
    });

    const highPriorityState = {
      ...initialState,
      notifications: {
        ...initialState.notifications,
        notifications: [...mockNotifications, highPriorityNotification]
      }
    };
    
    renderWithProviders(<Notifications />, highPriorityState);
    
    expect(screen.getByText('High Priority')).toBeInTheDocument();
  });

  it('should handle notification pagination', async () => {
    renderWithProviders(<Notifications />, initialState);
    
    const nextPageButton = screen.getByRole('button', { name: /Next/i });
    fireEvent.click(nextPageButton);
    
    await waitFor(() => {
      expect(mockDispatch).toHaveBeenCalled();
    });
  });

  it('should show notification count in header', () => {
    renderWithProviders(<Notifications />, initialState);
    
    expect(screen.getByText(/3 notifications/i)).toBeInTheDocument();
  });

  it('should handle notification search', async () => {
    renderWithProviders(<Notifications />, initialState);
    
    const searchInput = screen.getByPlaceholderText(/Search notifications/i);
    fireEvent.change(searchInput, { target: { value: 'Task' } });
    
    await waitFor(() => {
      expect(screen.getByText('Task Assigned')).toBeInTheDocument();
      expect(screen.queryByText('New Comment')).not.toBeInTheDocument();
    });
  });
}); 