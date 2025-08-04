import { createClient } from 'redis';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// Redis clients
const publisher = createClient({
  url: process.env.REDIS_URL
});

const subscriber = createClient({
  url: process.env.REDIS_URL 
});

// Connect to Redis
const connectRedis = async () => {
  try {
    await publisher.connect();
    await subscriber.connect();
  } catch (error) {
    console.error('❌ Failed to connect notification service Redis:', error);
  }
};

connectRedis();

// Event types
export interface NotificationEvent {
  type: 'WORKLOG' | 'MESSAGE' | 'TASK' | 'PROJECT' | 'SYSTEM';
  action: 'CREATED' | 'UPDATED' | 'DELETED' | 'ASSIGNED';
  userId: string;
  projectId?: string;
  data: any;
  timestamp: string;
}

// Channel names
export const CHANNELS = {
  USER_NOTIFICATIONS: (userId: string) => `notifications:user:${userId}`,
  PROJECT_NOTIFICATIONS: (projectId: string) => `notifications:project:${projectId}`,
  GLOBAL_NOTIFICATIONS: 'notifications:global'
};

// Publish notification event
export const publishNotification = async (event: NotificationEvent) => {
  try {
    const eventData = JSON.stringify(event);
    
    // Publish to user-specific channel
    await publisher.publish(CHANNELS.USER_NOTIFICATIONS(event.userId), eventData);
    
    // Publish to project channel if projectId exists
    if (event.projectId) {
      await publisher.publish(CHANNELS.PROJECT_NOTIFICATIONS(event.projectId), eventData);
    }
    
    // Save to database
    await prisma.notification.create({
      data: {
        title: getNotificationTitle(event),
        message: getNotificationMessage(event),
        type: mapEventTypeToNotificationType(event.type),
        userId: event.userId
      }
    });
  } catch (error) {
    console.error('❌ Failed to publish notification:', error);
  }
};

// Publish notification to all project members
export const publishProjectNotification = async (event: NotificationEvent) => {
  try {
    if (!event.projectId) {
      console.warn('No projectId provided for project notification');
      return;
    }

    // Get all project members
    const projectMembers = await prisma.projectMember.findMany({
      where: { projectId: event.projectId },
      include: { user: true }
    });

    // Create notifications for all project members (except the sender)
    for (const member of projectMembers) {
      if (member.userId === event.userId) {
        continue; // Skip sender
      }

      const memberEvent = {
        ...event,
        userId: member.userId
      };

      const eventData = JSON.stringify(memberEvent);
      
      // Publish to user-specific channel
      await publisher.publish(CHANNELS.USER_NOTIFICATIONS(member.userId), eventData);
      
      // Save to database
      await prisma.notification.create({
        data: {
          title: getNotificationTitle(memberEvent),
          message: getNotificationMessage(memberEvent),
          type: mapEventTypeToNotificationType(memberEvent.type),
          userId: member.userId
        }
      });
    }
    
  } catch (error) {
    console.error('❌ Failed to publish project notification:', error);
  }
};

// Subscribe to user notifications
export const subscribeToUserNotifications = (userId: string, callback: (event: NotificationEvent) => void) => {
  const channel = CHANNELS.USER_NOTIFICATIONS(userId);
  
  subscriber.subscribe(channel, (message) => {
    try {
      const event: NotificationEvent = JSON.parse(message);
      callback(event);
    } catch (error) {
      console.error('Failed to parse notification event:', error);
    }
  });
  
  return () => {
    subscriber.unsubscribe(channel);
  };
};

// Subscribe to project notifications
export const subscribeToProjectNotifications = (projectId: string, callback: (event: NotificationEvent) => void) => {
  const channel = CHANNELS.PROJECT_NOTIFICATIONS(projectId);
  
  subscriber.subscribe(channel, (message) => {
    try {
      const event: NotificationEvent = JSON.parse(message);
      callback(event);
    } catch (error) {
      console.error('Failed to parse notification event:', error);
    }
  });
  
  return () => {
    subscriber.unsubscribe(channel);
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

// Event creators
export const createWorklogEvent = (worklog: any, task: any, user: any): NotificationEvent => ({
  type: 'WORKLOG',
  action: 'CREATED',
  userId: task.assigneeId || task.createdById,
  projectId: task.projectId,
  data: {
    hours: worklog.hours,
    taskTitle: task.title,
    userName: `${user.firstName} ${user.lastName}`
  },
  timestamp: new Date().toISOString()
});

export const createMessageEvent = (message: any, project: any, user: any): NotificationEvent => ({
  type: 'MESSAGE',
  action: 'CREATED',
  userId: project.createdBy, // Notify project owner
  projectId: project.id,
  data: {
    projectName: project.name,
    userName: `${user.firstName} ${user.lastName}`,
    messageContent: message.content.substring(0, 50) + '...'
  },
  timestamp: new Date().toISOString()
});

export const createTaskEvent = (task: any, action: 'CREATED' | 'UPDATED' | 'ASSIGNED'): NotificationEvent => ({
  type: 'TASK',
  action,
  userId: task.assigneeId || task.createdById,
  projectId: task.projectId,
  data: {
    title: task.title,
    status: task.status,
    priority: task.priority
  },
  timestamp: new Date().toISOString()
});

export default {
  publishNotification,
  publishProjectNotification,
  subscribeToUserNotifications,
  subscribeToProjectNotifications,
  createWorklogEvent,
  createMessageEvent,
  createTaskEvent
}; 