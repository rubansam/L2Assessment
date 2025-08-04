import { Router } from 'express';
import { z } from 'zod';
import { PrismaClient } from '@prisma/client';
import { createError } from '../middleware/errorHandler';
import { authenticateToken, requireProjectAccess } from '../middleware/auth';
import { invalidateProjectCache } from '../services/analyticsService';
import { publishProjectNotification, createMessageEvent } from '../services/notificationService';

const router = Router();
const prisma = new PrismaClient();

// Validation schemas
const sendMessageSchema = z.object({
  content: z.string().min(1, 'Message content is required').max(1000, 'Message too long'),
  projectId: z.string().min(1, 'Project ID is required')
});

const markAsReadSchema = z.object({
  messageIds: z.array(z.string()).min(1, 'At least one message ID is required')
});

// Test endpoint to check if projects exist
router.get('/test/projects', async (req, res, next) => {
  try {
    const projects = await prisma.project.findMany({
      select: {
        id: true,
        name: true,
        members: {
          select: {
            userId: true,
            role: true,
            user: {
              select: {
                firstName: true,
                lastName: true,
                email: true
              }
            }
          }
        }
      }
    });

    res.json({
      success: true,
      data: {
        projects,
        count: projects.length
      }
    });
  } catch (error) {
    return next(error);
  }
});

// Get project messages
router.get('/:projectId',authenticateToken, requireProjectAccess, async (req, res, next) => {
  try {
    const projectId = req.params.projectId;
    const userId = (req as any).user.id;
    const { page = 1, limit = 50 } = req.query;

    console.log('Chat GET - projectId:', projectId);
    console.log('Chat GET - userId:', userId);

    // First, check if project exists
    const project = await prisma.project.findUnique({
      where: { id: projectId },
      include: {
        members: {
          select: {
            userId: true,
            role: true
          }
        }
      }
    });

    if (!project) {
      console.log('Project not found:', projectId);
      return res.status(404).json({ 
        success: false, 
        message: 'Project not found',
        projectId: projectId
      });
    }

    console.log('Project found:', project.name);
    console.log('Project members:', project.members);

    const pageNum = parseInt(page as string);
    const limitNum = parseInt(limit as string);
    const offset = (pageNum - 1) * limitNum;

    const messages = await prisma.message.findMany({
      where: { projectId },
      include: {
        sender: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            avatar: true,
            role: true
          }
        }
      },
      orderBy: { createdAt: 'desc' },
      skip: offset,
      take: limitNum
    });

    // Get total count for pagination
    const totalMessages = await prisma.message.count({
      where: { projectId }
    });

    // Mark messages as read by current user
    const unreadMessageIds = messages
      .filter(msg => !msg.readBy.includes(userId))
      .map(msg => msg.id);

    if (unreadMessageIds.length > 0) {
      await prisma.message.updateMany({
        where: { id: { in: unreadMessageIds } },
        data: {
          readBy: {
            push: userId
          }
        }
      });
    }

    return res.json({
      success: true,
      data: {
        messages: messages.reverse(), // Return in chronological order
        pagination: {
          page: pageNum,
          limit: limitNum,
          total: totalMessages,
          totalPages: Math.ceil(totalMessages / limitNum)
        }
      }
    });

    /*
    // Temporarily return empty messages until Message model is migrated
    return res.json({
      success: true,
      data: {
        messages: [],
        pagination: {
          page: 1,
          limit: 50,
          total: 0,
          totalPages: 0
        }
      }
    });
    */
  } catch (error) {
    return next(error);
  }
});

// Send message
router.post('/:projectId',authenticateToken, requireProjectAccess, async (req, res, next) => {
  try {
    const projectId = req.params.projectId;
    const userId = (req as any).user.id;
    const messageData = sendMessageSchema.parse(req.body);

    // Get project members for read receipts
    const project = await prisma.project.findUnique({
      where: { id: projectId },
      include: {
        members: {
          select: {
            userId: true,
            role: true
          }
        }
      }
    });

    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    // Create message
    const message = await prisma.message.create({
      data: {
        content: messageData.content,
        projectId,
        senderId: userId,
        readBy: [userId] // Sender has read the message
      },
      include: {
        sender: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            avatar: true,
            role: true
          }
        }
      }
    });

    // Create notification for all project members
    try {
      const event = createMessageEvent(message, project, (req as any).user);
      await publishProjectNotification(event);
    } catch (error) {
      console.error('❌ Failed to create chat notification:', error);
    }

    // Emit socket event to all project members except sender
    const io = req.app.get('io');
    if (io) {
      io.to(`project-${projectId}`).except(`user-${userId}`).emit('message-sent', {
        message
      });
    } else {
      console.log('❌ Socket.io not available');
    }

    // Invalidate project cache
    invalidateProjectCache(projectId);

    return res.json({
      success: true,
      data: message
    });
  } catch (error) {
    return next(error);
  }
});

// Mark messages as read
router.put('/:projectId/read',authenticateToken, requireProjectAccess, async (req, res, next) => {
  try {
    const projectId = req.params.projectId;
    const userId = (req as any).user.id;
    const { messageIds } = markAsReadSchema.parse(req.body);

    // Get messages that need to be updated
    const messages = await prisma.message.findMany({
      where: {
        id: { in: messageIds },
        projectId
      },
      select: {
        id: true,
        readBy: true
      }
    });

    // Update each message individually to handle JSON array properly
    for (const message of messages) {
      const readBy = message.readBy as string[];
      if (!readBy.includes(userId)) {
        await prisma.message.update({
          where: { id: message.id },
          data: {
            readBy: [...readBy, userId]
          }
        });
      }
    }

    // Emit socket event for read receipts
    const io = req.app.get('io');
    io.to(`project-${projectId}`).emit('messages-read', { 
      messageIds,
      readBy: userId
    });

    return res.json({
      success: true,
      message: 'Messages marked as read'
    });
  } catch (error) {
    return next(error);
  }
});

// Get unread message count for project
router.get('/:projectId/unread',authenticateToken, requireProjectAccess, async (req, res, next) => {
  try {
    const projectId = req.params.projectId;
    const userId = (req as any).user.id;

    // Get all messages for the project
    const messages = await prisma.message.findMany({
      where: {
        projectId,
        senderId: { not: userId } // Don't count own messages
      },
      select: {
        readBy: true
      }
    });

    // Count messages where user is not in readBy array
    const unreadCount = messages.filter(message => {
      const readBy = message.readBy as string[];
      return !readBy.includes(userId);
    }).length;

    return res.json({
      success: true,
      data: { unreadCount }
    });
  } catch (error) {
    return next(error);
  }
});

// Delete message (only sender or project owner/manager can delete)
router.delete('/:projectId/:messageId',authenticateToken, requireProjectAccess, async (req, res, next) => {
  try {
    const { projectId, messageId } = req.params;
    const userId = (req as any).user.id;
    const projectRole = (req as any).projectRole;

    const message = await prisma.message.findUnique({
      where: { id: messageId },
      include: {
        sender: {
          select: { id: true }
        }
      }
    });

    if (!message) {
      throw createError('Message not found', 404);
    }

    // Check permissions
    const canDelete = 
      message.sender.id === userId || 
      ['OWNER', 'MANAGER'].includes(projectRole);

    if (!canDelete) {
      throw createError('Insufficient permissions to delete message', 403);
    }

    await prisma.message.delete({
      where: { id: messageId }
    });

    // Emit socket event
    const io = req.app.get('io');
    io.to(`project-${projectId}`).emit('message-deleted', { messageId });

    return res.json({
      success: true,
      message: 'Message deleted successfully'
    });
  } catch (error) {
    return next(error);
  }
});

export default router; 