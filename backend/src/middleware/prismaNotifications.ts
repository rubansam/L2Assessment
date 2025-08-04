import { PrismaClient } from '@prisma/client';
import { 
  publishNotification, 
  publishProjectNotification,
  createWorklogEvent, 
  createMessageEvent, 
  createTaskEvent 
} from '../services/notificationService';

export const setupNotificationMiddleware = (prisma: PrismaClient) => {
  // Worklog notifications
  prisma.timeEntry.$use(async (params, next) => {
    const result = await next(params);
    
    if (params.action === 'create' && result) {
      try {
        // Get task and user details
        const task = await prisma.task.findUnique({
          where: { id: result.taskId },
          include: { project: true }
        });
        
        const user = await prisma.user.findUnique({
          where: { id: result.userId }
        });
        
        if (task && user) {
          const event = createWorklogEvent(result, task, user);
          await publishNotification(event);
        }
      } catch (error) {
        console.error('Failed to create worklog notification:', error);
      }
    }
    
    return result;
  });

  // Message notifications
  prisma.message.$use(async (params, next) => {
    const result = await next(params);
    
    if (params.action === 'create' && result) {
      try {
        // Get project and user details
        const project = await prisma.project.findUnique({
          where: { id: result.projectId }
        });
        
        const user = await prisma.user.findUnique({
          where: { id: result.senderId }
        });
        
        if (project && user) {
          const event = createMessageEvent(result, project, user);
          await publishProjectNotification(event);
        }
      } catch (error) {
        console.error('Failed to create message notification:', error);
      }
    }
    
    return result;
  });

  // Task notifications
  prisma.task.$use(async (params, next) => {
    const result = await next(params);
    
    if (params.action === 'create' && result) {
      try {
        const event = createTaskEvent(result, 'CREATED');
        await publishProjectNotification(event);
      } catch (error) {
        console.error('Failed to create task notification:', error);
      }
    }
    
    if (params.action === 'update' && result) {
      try {
        // Check if assignee changed
        if (params.args.data.assigneeId && params.args.data.assigneeId !== result.assigneeId) {
          const event = createTaskEvent(result, 'ASSIGNED');
          await publishNotification(event);
        } else {
          const event = createTaskEvent(result, 'UPDATED');
          await publishNotification(event);
        }
      } catch (error) {
        console.error('Failed to create task update notification:', error);
      }
    }
    
    return result;
  });

  // Project notifications
  prisma.project.$use(async (params, next) => {
    const result = await next(params);
    
    if (params.action === 'update' && result) {
      try {
        // Check if status changed
        if (params.args.data.status && params.args.data.status !== result.status) {
          await publishNotification({
            type: 'PROJECT',
            action: 'UPDATED',
            userId: result.createdBy,
            projectId: result.id,
            data: {
              name: result.name,
              status: result.status,
              previousStatus: params.args.data.status
            },
            timestamp: new Date().toISOString()
          });
        }
      } catch (error) {
        console.error('Failed to create project notification:', error);
      }
    }
    
    return result;
  });

  console.log('Prisma notification middleware setup complete');
}; 