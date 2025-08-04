import React, { useEffect } from 'react';
import { useSSENotifications } from '../hooks/useSSENotifications.ts';
import { useAppSelector } from '../store/hooks.ts';

interface SSENotificationProviderProps {
  children: React.ReactNode;
}

const SSENotificationProvider: React.FC<SSENotificationProviderProps> = ({ children }) => {
  const { user } = useAppSelector(state => state.auth);

  const { connect, disconnect, isConnected } = useSSENotifications({
    onConnect: () => {
      console.log('SSE notifications connected');
    },
    onDisconnect: () => {
      console.log('SSE notifications disconnected');
    },
    onError: (error) => {
      console.error('SSE notifications error:', error);
    },
    onNotification: (event) => {
      console.log('Real-time notification received:', event);
      
      // You can add custom notification handling here
      // For example, show a toast notification
      // Note: You can integrate with your preferred toast library here
      console.log('Notification:', getNotificationMessage(event));
    }
  });

  // Request notification permission on mount
  useEffect(() => {
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }
  }, []);

  // Reconnect when user changes
  useEffect(() => {
    if (user) {
      connect();
    } else {
      disconnect();
    }
  }, [user, connect, disconnect]);

  return (
    <>
      {children}
      {/* Optional: Show connection status */}
      {/* {process.env.NODE_ENV === 'development' && (
        <div 
          style={{
            position: 'fixed',
            bottom: '10px',
            right: '10px',
            padding: '5px 10px',
            borderRadius: '5px',
            fontSize: '12px',
            zIndex: 9999,
            backgroundColor: isConnected ? '#10b981' : '#ef4444',
            color: 'white'
          }}
        >
          SSE: {isConnected ? 'Connected' : 'Disconnected'}
        </div>
      )} */}
    </>
  );
};

// Helper function to get notification message
const getNotificationMessage = (event: any): string => {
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

export default SSENotificationProvider; 