import { useEffect, useRef, useCallback } from 'react';
import { useAppDispatch } from '../store/hooks.ts';
import { addNotification } from '../store/slices/notificationSlice.ts';

interface NotificationEvent {
  type: 'WORKLOG' | 'MESSAGE' | 'TASK' | 'PROJECT' | 'SYSTEM';
  action: 'CREATED' | 'UPDATED' | 'DELETED' | 'ASSIGNED';
  userId: string;
  projectId?: string;
  data: any;
  timestamp: string;
}

interface SSEOptions {
  onConnect?: () => void;
  onDisconnect?: () => void;
  onError?: (error: Event) => void;
  onNotification?: (event: NotificationEvent) => void;
}

export const useSSENotifications = (options: SSEOptions = {}) => {
  const eventSourceRef = useRef<EventSource | null>(null);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const dispatch = useAppDispatch();

  const connect = useCallback(() => {
    try {
      // Close existing connection
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
      }

      // Get auth token
      const token = localStorage.getItem('token');
      if (!token) {
        console.warn('No auth token found for SSE connection');
        return;
      }

      // Create SSE connection with token in URL (EventSource doesn't support custom headers)
      const eventSource = new EventSource(`${process.env.REACT_APP_API_URL}/notifications/sse?token=${encodeURIComponent(token)}`);
      eventSourceRef.current = eventSource;

      // Connection opened
      eventSource.onopen = () => {
        options.onConnect?.();
      };

      // Connection closed
      eventSource.addEventListener('close', () => {
        options.onDisconnect?.();
        
        // Attempt to reconnect after 5 seconds
        reconnectTimeoutRef.current = setTimeout(() => {
          connect();
        }, 5000);
      });

      // Connection error
      eventSource.onerror = (error) => {
        console.error('SSE connection error:', error);
        options.onError?.(error);
        eventSource.close();
      };

      // Listen for notification events
      eventSource.addEventListener('notification', (event) => {
        try {
          const notificationEvent: NotificationEvent = JSON.parse(event.data);
          
          // Get current user from localStorage
          const currentUser = JSON.parse(localStorage.getItem('user') || '{}');
          const currentUserId = currentUser.id;
          
          // Don't add notifications for the sender's own messages
          if (notificationEvent.type === 'MESSAGE' && notificationEvent.data?.userName) {
            const senderName = notificationEvent.data.userName;
            const currentUserName = `${currentUser.firstName} ${currentUser.lastName}`;
            if (senderName === currentUserName) {
              return;
            }
          }
          
          // Dispatch to Redux store
          dispatch(addNotification({
            id: Date.now().toString(), // Temporary ID
            title: getNotificationTitle(notificationEvent),
            message: getNotificationMessage(notificationEvent),
            type: mapEventTypeToNotificationType(notificationEvent.type),
            read: false,
            createdAt: notificationEvent.timestamp,
            userId: notificationEvent.userId
          }));
          
          // Call custom handler
          options.onNotification?.(notificationEvent);
          
          // Show browser notification if permission granted
          showBrowserNotification(notificationEvent);
        } catch (error) {
          console.error('Failed to parse notification event:', error);
        }
      });

      // Listen for ping events (keep connection alive)
      eventSource.addEventListener('ping', (event) => {
      });

      // Listen for connection confirmation
      eventSource.addEventListener('connected', (event) => {
        console.log('SSE connection confirmed');
      });

    } catch (error) {
      console.error('Failed to establish SSE connection:', error);
    }
  }, [dispatch, options]);

  const disconnect = useCallback(() => {
    if (eventSourceRef.current) {
      eventSourceRef.current.close();
      eventSourceRef.current = null;
    }
    
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
      reconnectTimeoutRef.current = null;
    }
  }, []);

  // Connect on mount
  useEffect(() => {
    connect();
    
    // Cleanup on unmount
    return () => {
      disconnect();
    };
  }, [connect, disconnect]);

  return {
    connect,
    disconnect,
    isConnected: eventSourceRef.current?.readyState === EventSource.OPEN
  };
};

// Helper functions
const getNotificationTitle = (event: NotificationEvent): string => {
  switch (event.type) {
    case 'WORKLOG':
      return event.action === 'CREATED' ? 'Work Log Added' : 'Work Log Updated';
    case 'MESSAGE':
      return event.action === 'CREATED' ? 'New Message' : 'Message Updated';
    case 'TASK':
      return event.action === 'ASSIGNED' ? 'Task Assigned' : 'Task Updated';
    case 'PROJECT':
      return 'Project Updated';
    default:
      return 'Notification';
  }
};

const getNotificationMessage = (event: NotificationEvent): string => {
  switch (event.type) {
    case 'WORKLOG':
      return `${event.data.hours}h logged on task: ${event.data.taskTitle}`;
    case 'MESSAGE':
      return `New message in project: ${event.data.projectName}`;
    case 'TASK':
      return event.action === 'ASSIGNED' 
        ? `Task "${event.data.title}" assigned to you`
        : `Task "${event.data.title}" updated`;
    case 'PROJECT':
      return `Project "${event.data.name}" status changed to ${event.data.status}`;
    default:
      return 'You have a new notification';
  }
};

const mapEventTypeToNotificationType = (eventType: string): 'TASK_ASSIGNED' | 'TASK_UPDATED' | 'COMMENT_ADDED' | 'PROJECT_UPDATED' | 'MILESTONE_DUE' | 'PROJECT_MESSAGE' | 'WORK_LOG_ADDED' => {
  switch (eventType) {
    case 'WORKLOG':
      return 'WORK_LOG_ADDED';
    case 'MESSAGE':
      return 'PROJECT_MESSAGE';
    case 'TASK':
      return 'TASK_UPDATED';
    case 'PROJECT':
      return 'PROJECT_UPDATED';
    default:
      return 'TASK_UPDATED';
  }
};

const showBrowserNotification = (event: NotificationEvent) => {
  if ('Notification' in window && Notification.permission === 'granted') {
    const title = getNotificationTitle(event);
    const message = getNotificationMessage(event);
    
    new Notification(title, {
      body: message,
      icon: '/favicon.ico',
      badge: '/favicon.ico'
    });
  }
}; 