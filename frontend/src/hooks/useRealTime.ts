import { useEffect } from 'react';
import { useSocket } from '../contexts/SocketContext.tsx';
import { useAppDispatch } from '../store/hooks.ts';
import { getDashboardDataRequest } from '../store/slices/dashboardSlice.ts';
import { getTasksRequest } from '../store/slices/taskSlice.ts';
import { getProjectsRequest } from '../store/slices/projectSlice.ts';
import { getNotificationsRequest, addNotification } from '../store/slices/notificationSlice.ts';
import { 
  messageReceived, 
  messageDeleted, 
  messagesRead, 
  userTyping
} from '../store/slices/chatSlice.ts';
import { select } from 'redux-saga/effects';
import { store } from '../store/index.ts';

export const useRealTime = () => {
  const { socket, isConnected } = useSocket();
  const dispatch = useAppDispatch();

  useEffect(() => {
    if (!socket || !isConnected) return;

    // Listen for task events
    const handleTaskCreated = (data: any) => {
      dispatch(getTasksRequest({}));
      dispatch(getDashboardDataRequest());
    };

    const handleTaskUpdated = (data: any) => {
      dispatch(getTasksRequest({}));
      dispatch(getDashboardDataRequest());
    };

    const handleTaskDeleted = (data: any) => {
      dispatch(getTasksRequest({}));
      dispatch(getDashboardDataRequest());
    };

    // Listen for project events
    const handleProjectCreated = (data: any) => {
      dispatch(getProjectsRequest({}));
      dispatch(getDashboardDataRequest());
    };

    const handleProjectUpdated = (data: any) => {
      dispatch(getProjectsRequest({}));
      dispatch(getDashboardDataRequest());
    };

    const handleProjectDeleted = (data: any) => {
      dispatch(getProjectsRequest({}));
      dispatch(getDashboardDataRequest());
    };

    // Listen for time entry events
    const handleTimeEntryCreated = (data: any) => {
      dispatch(getDashboardDataRequest());
    };

    const handleTimeEntryUpdated = (data: any) => {
      dispatch(getDashboardDataRequest());
    };

    const handleTimeEntryDeleted = (data: any) => {
      dispatch(getDashboardDataRequest());
    };

    // Listen for notification events
    const handleNotification = (data: any) => {
      if (data.notification && data.notification.id) {
        // Use addNotification for immediate badge update
        dispatch(addNotification(data.notification));
      } else {
        // Fallback to fetching all notifications if notification data is not provided
        dispatch(getNotificationsRequest({}));
      }
    };

    // Listen for comment events
    const handleCommentAdded = (data: any) => {
      // Refresh task details if needed
    };

    // Listen for member events
    const handleMemberAdded = (data: any) => {
      dispatch(getProjectsRequest({}));
    };

    const handleMemberRemoved = (data: any) => {
      dispatch(getProjectsRequest({}));
    };

    // Listen for chat events
    const handleMessageSent = (data: any) => {
      
      // Get current user from Redux state
      const authState = store.getState().auth;
      const currentUserId = authState.user?.id;
      // Don't process if it's the current user's message (to avoid duplicates)
      if (data.message && data.message.senderId === currentUserId) {
        return;
      }
      
      if (data.message) {
        dispatch(messageReceived(data.message));
      } else {
        console.log('❌ No message data in event');
      }
    };

    const handleMessageDeleted = (data: any) => {
      dispatch(messageDeleted(data.messageId));
    };

    const handleMessagesRead = (data: any) => {
      dispatch(messagesRead(data));
    };

    const handleUserTyping = (data: any) => {
      dispatch(userTyping(data));
    };

    // Add event listeners
    socket.on('task-created', handleTaskCreated);
    socket.on('task-updated', handleTaskUpdated);
    socket.on('task-deleted', handleTaskDeleted);
    
    socket.on('project-created', handleProjectCreated);
    socket.on('project-updated', handleProjectUpdated);
    socket.on('project-deleted', handleProjectDeleted);
    
    socket.on('time-entry-created', handleTimeEntryCreated);
    socket.on('time-entry-updated', handleTimeEntryUpdated);
    socket.on('time-entry-deleted', handleTimeEntryDeleted);
    
    socket.on('notification', handleNotification);
    socket.on('comment-added', handleCommentAdded);
    
    socket.on('member-added', handleMemberAdded);
    socket.on('member-removed', handleMemberRemoved);

    // Chat events
    socket.on('message-sent', handleMessageSent);
    socket.on('message-deleted', handleMessageDeleted);
    socket.on('messages-read', handleMessagesRead);
    socket.on('user-typing', handleUserTyping);

    // Cleanup function
    return () => {
      socket.off('task-created', handleTaskCreated);
      socket.off('task-updated', handleTaskUpdated);
      socket.off('task-deleted', handleTaskDeleted);
      
      socket.off('project-created', handleProjectCreated);
      socket.off('project-updated', handleProjectUpdated);
      socket.off('project-deleted', handleProjectDeleted);
      
      socket.off('time-entry-created', handleTimeEntryCreated);
      socket.off('time-entry-updated', handleTimeEntryUpdated);
      socket.off('time-entry-deleted', handleTimeEntryDeleted);
      
      socket.off('notification', handleNotification);
      socket.off('comment-added', handleCommentAdded);
      
      socket.off('member-added', handleMemberAdded);
      socket.off('member-removed', handleMemberRemoved);

      // Chat events
      socket.off('message-sent', handleMessageSent);
      socket.off('message-deleted', handleMessageDeleted);
      socket.off('messages-read', handleMessagesRead);
      socket.off('user-typing', handleUserTyping);
    };
  }, [socket, isConnected, dispatch]);
}; 