import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { Notification } from '../../types';

interface NotificationState {
  notifications: Notification[];
  unreadCount: number;
  loading: boolean;
  error: string | null;
}

const initialState: NotificationState = {
  notifications: [],
  unreadCount: 0,
  loading: false,
  error: null,
};

const notificationSlice = createSlice({
  name: 'notifications',
  initialState,
  reducers: {
    // Get notifications
    getNotificationsRequest: (state, action: PayloadAction<{ read?: boolean; type?: string; limit?: number }>) => {
      state.loading = true;
      state.error = null;
    },
    getNotificationsSuccess: (state, action: PayloadAction<{ notifications: Notification[]; unreadCount: number }>) => {
      state.loading = false;
      state.notifications = action.payload.notifications;
      state.unreadCount = action.payload.unreadCount;
      state.error = null;
    },
    getNotificationsFailure: (state, action: PayloadAction<string>) => {
      state.loading = false;
      state.error = action.payload;
    },

    // Mark notification as read
    markNotificationReadRequest: (state, action: PayloadAction<string>) => {
      state.loading = true;
      state.error = null;
    },
    markNotificationReadSuccess: (state, action: PayloadAction<Notification>) => {
      state.loading = false;
      const index = state.notifications.findIndex(n => n.id === action.payload.id);
      if (index !== -1) {
        state.notifications[index] = action.payload;
      }
      if (!action.payload.read) {
        state.unreadCount = Math.max(0, state.unreadCount - 1);
      }
      state.error = null;
    },
    markNotificationReadFailure: (state, action: PayloadAction<string>) => {
      state.loading = false;
      state.error = action.payload;
    },

    // Mark all notifications as read
    markAllNotificationsReadRequest: (state) => {
      state.loading = true;
      state.error = null;
    },
    markAllNotificationsReadSuccess: (state) => {
      state.loading = false;
      state.notifications = state.notifications.map(n => ({ ...n, read: true }));
      state.unreadCount = 0;
      state.error = null;
    },
    markAllNotificationsReadFailure: (state, action: PayloadAction<string>) => {
      state.loading = false;
      state.error = action.payload;
    },

    // Delete notification
    deleteNotificationRequest: (state, action: PayloadAction<string>) => {
      state.loading = true;
      state.error = null;
    },
    deleteNotificationSuccess: (state, action: PayloadAction<string>) => {
      state.loading = false;
      const deletedNotification = state.notifications.find(n => n.id === action.payload);
      if (deletedNotification && !deletedNotification.read) {
        state.unreadCount = Math.max(0, state.unreadCount - 1);
      }
      state.notifications = state.notifications.filter(n => n.id !== action.payload);
      state.error = null;
    },
    deleteNotificationFailure: (state, action: PayloadAction<string>) => {
      state.loading = false;
      state.error = action.payload;
    },

    // Delete all read notifications
    deleteReadNotificationsRequest: (state) => {
      state.loading = true;
      state.error = null;
    },
    deleteReadNotificationsSuccess: (state) => {
      state.loading = false;
      state.notifications = state.notifications.filter(n => !n.read);
      state.error = null;
    },
    deleteReadNotificationsFailure: (state, action: PayloadAction<string>) => {
      state.loading = false;
      state.error = action.payload;
    },

    // Clear all notifications
    clearAllNotificationsRequest: (state) => {
      state.loading = true;
      state.error = null;
    },
    clearAllNotificationsSuccess: (state) => {
      state.loading = false;
      state.notifications = [];
      state.unreadCount = 0;
      state.error = null;
    },
    clearAllNotificationsFailure: (state, action: PayloadAction<string>) => {
      state.loading = false;
      state.error = action.payload;
    },

    // Add new notification (for real-time updates)
    addNotification: (state, action: PayloadAction<Notification>) => {
      state.notifications.unshift(action.payload);
      state.unreadCount += 1;
    },

    // Clear error
    clearError: (state) => {
      state.error = null;
    },

    // Reset state
    resetNotifications: (state) => {
      state.notifications = [];
      state.unreadCount = 0;
      state.loading = false;
      state.error = null;
    },
  },
});

export const {
  getNotificationsRequest,
  getNotificationsSuccess,
  getNotificationsFailure,
  markNotificationReadRequest,
  markNotificationReadSuccess,
  markNotificationReadFailure,
  markAllNotificationsReadRequest,
  markAllNotificationsReadSuccess,
  markAllNotificationsReadFailure,
  deleteNotificationRequest,
  deleteNotificationSuccess,
  deleteNotificationFailure,
  deleteReadNotificationsRequest,
  deleteReadNotificationsSuccess,
  deleteReadNotificationsFailure,
  clearAllNotificationsRequest,
  clearAllNotificationsSuccess,
  clearAllNotificationsFailure,
  addNotification,
  clearError,
  resetNotifications,
} = notificationSlice.actions;

export default notificationSlice.reducer; 