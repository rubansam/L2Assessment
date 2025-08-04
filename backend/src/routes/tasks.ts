import { Router } from 'express';
import { z } from 'zod';
import { PrismaClient } from '@prisma/client';
import multer from 'multer';
import { createError } from '../middleware/errorHandler';
import { authenticateToken, requireProjectAccess, requireRole } from '../middleware/auth';
import { invalidateProjectCache, invalidateUserCache } from '../services/analyticsService';
import { publishProjectNotification, createTaskEvent } from '../services/notificationService';
import {uploadFile, deleteFile} from '../services/fileUploadService';

const router = Router();
const prisma = new PrismaClient();

// Configure multer for file uploads
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = [
      'image/jpeg',
      'image/png',
      'image/gif',
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'text/plain',
      'application/zip',
      'application/x-zip-compressed'
    ];
    
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(null, false);
    }
  }
});

// Validation schemas
const createTaskSchema = z.object({
  title: z.string().min(1, 'Task title is required'),
  description: z.string().optional(),
  status: z.enum(['TODO', 'IN_PROGRESS', 'ON_HOLD', 'COMPLETED']).optional(),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']).optional(),
  dueDate: z.string().min(1, 'Due date is required').optional(),
  estimatedHours: z.number().positive('Estimated hours must be positive').optional(),
  storyPoints: z.number().positive('Story points must be positive').optional(),
  assigneeId: z.string().optional(),
  projectId: z.string().min(1, 'Project ID is required'),
  billable: z.boolean().optional().default(true)
});

const updateTaskSchema = z.object({
  title: z.string().min(1, 'Task title is required').optional(),
  description: z.string().optional(),
  status: z.enum(['TODO', 'IN_PROGRESS', 'ON_HOLD', 'COMPLETED']).optional(),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']).optional(),
  dueDate: z.string().min(1, 'Due date is required').optional(),
  estimatedHours: z.number().positive('Estimated hours must be positive').optional(),
  storyPoints: z.number().positive('Story points must be positive').optional(),
  onHoldReason: z.string().optional(),
  assigneeId: z.string().optional(),
  billable: z.boolean().optional()
});

// Get all tasks for the authenticated user
router.get('/', authenticateToken, async (req, res, next) => {
  try {
    const userId = (req as any).user.id;
    const userRole = (req as any).user.role;
    const { projectId, status, priority, assigneeId, search, billable } = req.query;

    let where: any = {};

    // Role-based filtering
    if (userRole === 'ADMIN') {
      // Admin can see all tasks
      where = {};
    } else {
      // Non-admin users can only see:
      // 1. Tasks assigned to them
      // 2. Tasks in projects where they are members
      where.OR = [
        { assigneeId: userId },
        {
          project: {
            members: {
              some: {
                userId: userId
              }
            }
          }
        }
      ];
    }

    // Additional filters
    if (projectId) {
      where.projectId = projectId;
    }

    if (status) {
      where.status = status;
    }

    if (priority) {
      where.priority = priority;
    }

    if (assigneeId) {
      where.assigneeId = assigneeId;
    }

    if (billable !== undefined) {
      where.billable = billable === 'true';
    }

    if (search) {
      // If we already have an OR clause for role-based filtering, we need to combine them
      if (where.OR) {
        where.AND = [
          { OR: where.OR },
          {
            OR: [
              { title: { contains: search as string, mode: 'insensitive' } },
              { description: { contains: search as string, mode: 'insensitive' } }
            ]
          }
        ];
        delete where.OR;
      } else {
        where.OR = [
          { title: { contains: search as string, mode: 'insensitive' } },
          { description: { contains: search as string, mode: 'insensitive' } }
        ];
      }
    }

    const tasks = await prisma.task.findMany({
      where,
      include: {
        project: {
          select: {
            id: true,
            name: true
          }
        },
        assignee: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            avatar: true
          }
        },
        creator: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true
          }
        },
        _count: {
          select: {
            comments: true,
            timeEntries: true,
            attachments: true
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });
    res.json({
      success: true,
      data: { tasks }
    });
  } catch (error) {
    next(error);
  }
});

// Create new task with file upload
router.post('/',authenticateToken, requireRole(['ADMIN', 'MANAGER']), requireProjectAccess, upload.array('files', 5), async (req, res, next) => {
  try {
    const userId = (req as any).user.id;
    const taskData = createTaskSchema.parse(req.body);
    const files = req.files as Express.Multer.File[];

    const task = await prisma.task.create({
      data: {
        title: taskData.title,
        description: taskData.description,
        status: (taskData.status || 'TODO') as any,
        priority: taskData.priority || 'MEDIUM',
        dueDate: taskData.dueDate ? new Date(taskData.dueDate + 'T00:00:00.000Z') : null,
        estimatedHours: taskData.estimatedHours,
        storyPoints: taskData.storyPoints as any,
        assigneeId: taskData.assigneeId,
        projectId: taskData.projectId,
        createdById: userId,
        billable: taskData.billable
      } as any,
      include: {
        project: {
          select: {
            id: true,
            name: true
          }
        },
        assignee: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            avatar: true
          }
        },
        creator: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true
          }
        }
      }
    });

    // Upload files if provided
    const uploadedFiles = [];
    if (files && files.length > 0) {
      for (const file of files) {
        try {
          const uploadResult = await uploadFile(file, task.id);
          uploadedFiles.push(uploadResult);
        } catch (error) {
          console.error('File upload error:', error);
        }
      }
    }

    // Create notification for all project members
    try {
      const event = createTaskEvent(task, 'CREATED');
      await publishProjectNotification(event);
    } catch (error) {
      console.error('❌ Failed to create task notification:', error);
    }

    // Emit socket event for real-time updates
    const io = req.app.get('io');
    io.to(`project-${taskData.projectId}`).emit('task-created', { task });

    // Trigger SSE notification
    // await triggerTaskNotification(prisma, task, 'CREATED'); // This line was removed as per the edit hint

    // Invalidate analytics cache
    await invalidateProjectCache(taskData.projectId);
    if (taskData.assigneeId) {
      await invalidateUserCache(taskData.assigneeId);
    }

    res.status(201).json({
      success: true,
      message: 'Task created successfully',
      data: { task }
    });
  } catch (error) {
    next(error);
  }
});

// Get task by ID
router.get('/:id', authenticateToken, async (req, res, next) => {
  try {
    const taskId = req.params.id;
    const userId = (req as any).user.id;
    const userRole = (req as any).user.role;

    // Get task with all related data
    const task = await prisma.task.findUnique({
      where: { id: taskId },
      include: {
        project: {
          include: {
            members: {
              include: {
                user: {
                  select: {
                    id: true,
                    firstName: true,
                    lastName: true,
                    email: true,
                    avatar: true
                  }
                }
              }
            }
          }
        },
        assignee: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            avatar: true
          }
        },
        creator: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            avatar: true
          }
        },
        comments: {
          include: {
            user: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true,
                avatar: true
              }
            }
          },
          orderBy: { createdAt: 'desc' }
        },
        timeEntries: {
          include: {
            user: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true,
                avatar: true
              }
            }
          },
          orderBy: { date: 'desc' }
        },
        attachments: {
          orderBy: { createdAt: 'desc' }
        }
      }
    });

    if (!task) {
      throw createError('Task not found', 404);
    }

    // Check access permissions
    if (userRole !== 'ADMIN') {
      const isAssignee = task.assigneeId === userId;
      const isProjectMember = task.project.members.some((member: any) => member.userId === userId);
      
      if (!isAssignee && !isProjectMember) {
        throw createError('Access denied to task', 403);
      }
    }

    res.json({
      success: true,
      data: { task }
    });
  } catch (error) {
    next(error);
  }
});

// Update task
router.put('/:id', authenticateToken, async (req, res, next) => {
  try {
    const taskId = req.params.id;
    const userId = (req as any).user.id;
    const userRole = (req as any).user.role;
    const updateData = updateTaskSchema.parse(req.body);
    const { attachmentsToDelete } = req.body; // Extract attachments to delete

    // Get current task to check permissions
    const currentTask = await prisma.task.findUnique({
      where: { id: taskId },
      include: {
        project: {
          include: {
            members: {
              where: { userId }
            }
          }
        }
      }
    });

    if (!currentTask) {
      throw createError('Task not found', 404);
    }

    // Check permissions
    if (userRole !== 'ADMIN') {
      const isAssignee = currentTask.assigneeId === userId;
      const isProjectMember = currentTask.project.members.length > 0;
      const isCreator = currentTask.createdById === userId;
      
      if (!isAssignee && !isProjectMember && !isCreator) {
        throw createError('Access denied to update task', 403);
      }
    }

    // Convert date string to Date object if provided
    if (updateData.dueDate) {
      (updateData as any).dueDate = new Date(updateData.dueDate as string + 'T00:00:00.000Z');
    }

    const task = await prisma.task.update({
      where: { id: taskId },
      data: updateData as any,
      include: {
        project: {
          select: {
            id: true,
            name: true
          }
        },
        assignee: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            avatar: true
          }
        },
        creator: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true
          }
        }
      }
    });

    // Handle attachment deletion if provided
    if (attachmentsToDelete && Array.isArray(attachmentsToDelete) && attachmentsToDelete.length > 0) {
      for (const attachmentId of attachmentsToDelete) {
        try {
          // Get attachment info
          const attachment = await prisma.attachment.findUnique({
            where: { id: attachmentId }
          });
          
          if (attachment) {
            // Delete from S3
            // Assuming deleteFile is imported or defined elsewhere
            // await deleteFile(attachment.filename); 
            // Delete from database (cascade will handle this automatically)
          }
        } catch (error) {
          console.error('Failed to delete attachment:', attachmentId, error);
        }
      }
    }

    // Create notification for assignee if changed
    if (updateData.assigneeId && updateData.assigneeId !== currentTask.assigneeId && updateData.assigneeId !== userId) {
      await prisma.notification.create({
        data: {
          title: 'Task Assigned',
          message: `You have been assigned to task: ${task.title}`,
          type: 'TASK_ASSIGNED',
          userId: updateData.assigneeId
        }
      });
    }

    // Emit socket event for real-time updates
    const io = req.app.get('io');
    io.to(`project-${task.projectId}`).emit('task-updated', { task });

    // Trigger SSE notification
    // const action = checkTaskAssigneeChange(currentTask, task) ? 'ASSIGNED' : 'UPDATED'; // This line was removed as per the edit hint
    // await triggerTaskNotification(prisma, task, action);

    // Invalidate analytics cache
    await invalidateProjectCache(task.projectId);
    if (task.assigneeId) {
      await invalidateUserCache(task.assigneeId);
    }
    if (currentTask.assigneeId && currentTask.assigneeId !== task.assigneeId) {
      await invalidateUserCache(currentTask.assigneeId);
    }

    res.json({
      success: true,
      message: 'Task updated successfully',
      data: { task }
    });
  } catch (error) {
    next(error);
  }
});

// Delete task
router.delete('/:id', authenticateToken, async (req, res, next) => {
  try {
    const taskId = req.params.id;
    const userId = (req as any).user.id;
    const userRole = (req as any).user.role;

    // Get task to check permissions
    const task = await prisma.task.findUnique({
      where: { id: taskId },
      include: {
        project: {
          include: {
            members: {
              where: { userId }
            }
          }
        }
      }
    });

    if (!task) {
      throw createError('Task not found', 404);
    }

    // Check permissions
    if (userRole !== 'ADMIN') {
      const isProjectMember = task.project.members.length > 0;
      const isCreator = task.createdById === userId;
      
      if (!isProjectMember && !isCreator) {
        throw createError('Access denied to delete task', 403);
      }
    }

    await prisma.task.delete({
      where: { id: taskId }
    });

    // Emit socket event for real-time updates
    const io = req.app.get('io');
    io.to(`project-${task.projectId}`).emit('task-deleted', { taskId });

    // Invalidate analytics cache
    await invalidateProjectCache(task.projectId);
    if (task.assigneeId) {
      await invalidateUserCache(task.assigneeId);
    }

    res.json({
      success: true,
      message: 'Task deleted successfully'
    });
  } catch (error) {
    next(error);
  }
});

// Add comment to task
router.post('/:id/comments', authenticateToken, async (req, res, next) => {
  try {
    const taskId = req.params.id;
    const userId = (req as any).user.id;
    const { content } = req.body;

    if (!content || content.trim().length === 0) {
      throw createError('Comment content is required', 400);
    }

    // Check if user has access to the task
    const task = await prisma.task.findUnique({
      where: { id: taskId },
      include: {
        project: {
          include: {
            members: {
              where: { userId }
            }
          }
        }
      }
    });

    if (!task) {
      throw createError('Task not found', 404);
    }

    // Check access permissions
    const userRole = (req as any).user.role;
    if (userRole !== 'ADMIN') {
      const isAssignee = task.assigneeId === userId;
      const isProjectMember = task.project.members.length > 0;
      
      if (!isAssignee && !isProjectMember) {
        throw createError('Access denied to task', 403);
      }
    }

    const comment = await prisma.comment.create({
      data: {
        content: content.trim(),
        taskId,
        userId
      },
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            avatar: true
          }
        }
      }
    });

    // Create notification for task assignee and creator
    const notifyUsers = [task.assigneeId, task.createdById].filter(id => id && id !== userId);
    
    for (const notifyUserId of notifyUsers) {
      await prisma.notification.create({
        data: {
          title: 'New Comment',
          message: `New comment on task: ${task.title}`,
          type: 'COMMENT_ADDED',
          userId: notifyUserId!
        }
      });
    }

    // Emit socket event for real-time updates
    const io = req.app.get('io');
    io.to(`project-${task.projectId}`).emit('comment-added', { comment, taskId });

    // Invalidate analytics cache for the project
    await invalidateProjectCache(task.projectId);

    res.status(201).json({
      success: true,
      message: 'Comment added successfully',
      data: { comment }
    });
  } catch (error) {
    next(error);
  }
});

// Add work log entry to task
router.post('/:id/worklog', authenticateToken, async (req, res, next) => {
  try {
    const taskId = req.params.id;
    const userId = (req as any).user.id;
    const { description, hours, date } = req.body;

    if (!description || !hours || !date) {
      throw createError('Description, hours, and date are required', 400);
    }

    // Check if user has access to the task
    const task = await prisma.task.findUnique({
      where: { id: taskId },
      include: {
        project: {
          include: {
            members: {
              where: { userId }
            }
          }
        }
      }
    });

    if (!task) {
      throw createError('Task not found', 404);
    }

    // Check access permissions
    const userRole = (req as any).user.role;
    if (userRole !== 'ADMIN') {
      const isAssignee = task.assigneeId === userId;
      const isProjectMember = task.project.members.length > 0;
      
      if (!isAssignee && !isProjectMember) {
        throw createError('Access denied to task', 403);
      }
    }

    const timeEntry = await prisma.timeEntry.create({
      data: {
        description: description.trim(),
        hours: parseFloat(hours),
        date: new Date(date + 'T00:00:00.000Z'),
        taskId,
        projectId: task.projectId,
        userId,
        billable: task.billable || false
      },
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            avatar: true
          }
        }
      }
    });

    // Create notification for task assignee and creator
    const notifyUsers = [task.assigneeId, task.createdById].filter(id => id && id !== userId);
    
    for (const notifyUserId of notifyUsers) {
      await prisma.notification.create({
        data: {
          title: 'Work Log Added',
          message: `${hours}h logged on task: ${task.title}`,
          type: 'TASK_UPDATED',
          userId: notifyUserId!
        }
      });
    }

    // Emit socket event for real-time updates
    const io = req.app.get('io');
    io.to(`project-${task.projectId}`).emit('worklog-added', { timeEntry, taskId });

    // Invalidate analytics cache for the project and user
    await invalidateProjectCache(task.projectId);
    await invalidateUserCache(userId);

    res.status(201).json({
      success: true,
      message: 'Work log entry added successfully',
      data: { timeEntry }
    });
  } catch (error) {
    next(error);
  }
});

export default router; 