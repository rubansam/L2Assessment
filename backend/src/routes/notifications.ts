import express from 'express';
import { PrismaClient } from '@prisma/client';
import { authenticateToken } from '../middleware/auth';
import { 
  subscribeToUserNotifications, 
  subscribeToProjectNotifications,
  NotificationEvent 
} from '../services/notificationService';

const router = express.Router();
const sseRouter = express.Router();
const prisma = new PrismaClient();

// SSE endpoint for real-time notifications (no auth middleware)
sseRouter.get('/', (req, res) => {
  // Get token from query parameter (EventSource doesn't support custom headers)
  const token = req.query.token as string;
  
  if (!token) {
    return res.status(401).json({ success: false, message: 'No token provided' });
  }

  // Verify token manually
  try {
    const jwt = require('jsonwebtoken');
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key');

    
    // Extract user ID from JWT token (it's stored as 'userId')
    const userId = decoded.userId;
    
    if (!userId) {
      console.error('No user ID found in JWT token:', decoded);
      return res.status(401).json({ success: false, message: 'Invalid token - no user ID' });
    }
    
    // Set SSE headers
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'Cache-Control'
    });

    // Send initial connection message
    res.write(`event: connected\ndata: ${JSON.stringify({ userId, timestamp: new Date().toISOString() })}\n\n`);

    // Subscribe to user notifications
    const unsubscribeUser = subscribeToUserNotifications(userId, (event: NotificationEvent) => {
      // Don't send notifications to the sender for their own messages
      if (event.type === 'MESSAGE' && event.userId === userId) {
        return;
      }
      
      res.write(`event: notification\ndata: ${JSON.stringify(event)}\n\n`);
    });
  

    // Subscribe to project notifications (get user's projects)
    const getUserProjects = async () => {
      try {
        const userProjects = await prisma.projectMember.findMany({
          where: { userId },
          include: { project: true }
        });


        const unsubscribeProject = userProjects.map(member => 
          subscribeToProjectNotifications(member.projectId, (event: NotificationEvent) => {
            // Don't send notifications to the sender for their own messages
            if (event.type === 'MESSAGE' && event.userId === userId) {
              return;
            }
            
            res.write(`event: notification\ndata: ${JSON.stringify(event)}\n\n`);
          })
        );

        return unsubscribeProject;
      } catch (error) {
        console.error('Failed to get user projects:', error);
        return [];
      }
    };

    getUserProjects().then(unsubscribeProject => {
      // Handle client disconnect
      req.on('close', () => {
        unsubscribeUser();
        unsubscribeProject.forEach(unsub => unsub());
      });
    });

    // Keep connection alive
    const keepAlive = setInterval(() => {
      res.write(`event: ping\ndata: ${JSON.stringify({ timestamp: new Date().toISOString() })}\n\n`);
    }, 30000); // Send ping every 30 seconds

    req.on('close', () => {
      clearInterval(keepAlive);
    });
    
    // Explicit return for successful case
    return;
  } catch (error) {
    console.error('SSE authentication error:', error);
    return res.status(401).json({ success: false, message: 'Invalid token' });
  }
});

// Protected notification routes
router.get('/', authenticateToken, async (req, res) => {
  try {
    const userId = (req as any).user.id;
    const { page = 1, limit = 20, unreadOnly = false } = req.query;

    const skip = (parseInt(page as string) - 1) * parseInt(limit as string);
    
    const where: any = { userId };
    if (unreadOnly === 'true') {
      where.read = false;
    }

    const [notifications, total, unreadCount] = await Promise.all([
      prisma.notification.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: parseInt(limit as string)
      }),
      prisma.notification.count({ where }),
      prisma.notification.count({ where: { userId, read: false } })
    ]);

    res.json({
      success: true,
      data: {
        notifications,
        unreadCount,
        pagination: {
          page: parseInt(page as string),
          limit: parseInt(limit as string),
          total,
          pages: Math.ceil(total / parseInt(limit as string))
        }
      }
    });
  } catch (error) {
    console.error('Get notifications error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get notifications'
    });
  }
});

// Mark notification as read
router.put('/:id/read', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const userId = (req as any).user.id;

    // First check if notification exists
    const existingNotification = await prisma.notification.findFirst({
      where: { id, userId }
    });

    if (!existingNotification) {
      return res.status(404).json({
        success: false,
        message: 'Notification not found'
      });
    }

    // Update the notification
    const updatedNotification = await prisma.notification.update({
      where: { id },
      data: { read: true }
    });

    return res.json({
      success: true,
      data: {
        notification: updatedNotification
      },
      message: 'Notification marked as read'
    });
  } catch (error) {
    console.error('Mark notification read error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to mark notification as read'
    });
  }
});

// Mark all notifications as read
router.put('/read-all', authenticateToken, async (req, res) => {
  try {
    const userId = (req as any).user.id;

    await prisma.notification.updateMany({
      where: { userId, read: false },
      data: { read: true }
    });

    return res.json({
      success: true,
      message: 'All notifications marked as read'
    });
  } catch (error) {
    console.error('Mark all notifications read error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to mark all notifications as read'
    });
  }
});

// Delete read notifications (must come before /:id route)
router.delete('/read', authenticateToken, async (req, res) => {
  try {
    const userId = (req as any).user.id;

    const deletedCount = await prisma.notification.deleteMany({
      where: { userId, read: true }
    });

    return res.json({
      success: true,
      message: `${deletedCount.count} read notifications deleted successfully`
    });
  } catch (error) {
    console.error('Delete read notifications error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to delete read notifications'
    });
  }
});

// Clear all notifications (must come before /:id route)
router.delete('/', authenticateToken, async (req, res) => {
  try {
    const userId = (req as any).user.id;

    await prisma.notification.deleteMany({
      where: { userId }
    });

    return res.json({
      success: true,
      message: 'All notifications cleared successfully'
    });
  } catch (error) {
    console.error('Clear all notifications error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to clear notifications'
    });
  }
});

// Delete individual notification (must come after specific routes)
router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const userId = (req as any).user.id;
    // First check if notification exists
    const existingNotification = await prisma.notification.findFirst({
      where: { id, userId }
    });

    if (!existingNotification) {
      return res.status(404).json({
        success: false,
        message: 'Notification not found'
      });
    }

    const deletedCount = await prisma.notification.deleteMany({
      where: { id, userId }
    });


    if (deletedCount.count === 0) {
      return res.status(404).json({
        success: false,
        message: 'Notification not found'
      });
    }

    return res.json({
      success: true,
      message: 'Notification deleted successfully'
    });
  } catch (error) {
    console.error('Delete notification error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to delete notification'
    });
  }
});

export { router as default, sseRouter }; 