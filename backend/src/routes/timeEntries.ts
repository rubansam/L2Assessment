import { Router } from 'express';
import { z } from 'zod';
import { PrismaClient } from '@prisma/client';
import { createError } from '../middleware/errorHandler';
import { authenticateToken, requireRole } from '../middleware/auth';
import { invalidateProjectCache, invalidateUserCache } from '../services/analyticsService';
import { publishNotification, createWorklogEvent } from '../services/notificationService';

const router = Router();
const prisma = new PrismaClient();

// Validation schemas
const createTimeEntrySchema = z.object({
  taskId: z.string().min(1, 'Task ID is required'),
  description: z.string().optional(),
  hours: z.number().positive('Hours must be positive'),
  date: z.string().min(1, 'Date is required')
});

const updateTimeEntrySchema = z.object({
  description: z.string().optional(),
  hours: z.number().positive('Hours must be positive').optional(),
  date: z.string().min(1, 'Date is required').optional()
});

// Get all time entries for the authenticated user
router.get('/', authenticateToken, async (req, res, next) => {
  try {
    const userId = (req as any).user.id;
    const { taskId, projectId, startDate, endDate } = req.query;

    const where: any = {
      userId: userId
    };

    if (taskId) {
      where.taskId = taskId;
    }

    if (startDate || endDate) {
      where.date = {};
      if (startDate) {
        where.date.gte = new Date(startDate as string);
      }
      if (endDate) {
        where.date.lte = new Date(endDate as string);
      }
    }

    const timeEntries = await prisma.timeEntry.findMany({
      where,
      include: {
        task: {
          select: {
            id: true,
            title: true,
            project: {
              select: {
                id: true,
                name: true
              }
            }
          }
        },
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true
          }
        }
      },
      orderBy: { date: 'desc' }
    });

    // Filter by project if specified
    let filteredEntries = timeEntries;
    if (projectId) {
      filteredEntries = timeEntries.filter((entry: any) => entry.task.project.id === projectId);
    }

    // Calculate total hours
    const totalHours = filteredEntries.reduce((sum: number, entry: any) => sum + entry.hours, 0);

    res.json({
      success: true,
      data: { 
        timeEntries: filteredEntries,
        totalHours
      }
    });
  } catch (error) {
    next(error);
  }
});

// Create new time entry
router.post('/', authenticateToken, async (req, res, next) => {
  try {
    const userId = (req as any).user.id;
    const timeEntryData = createTimeEntrySchema.parse(req.body);

    // Check if user has access to the task
    const task = await prisma.task.findUnique({
      where: { id: timeEntryData.taskId },
      include: {
        project: {
          select: {
            id: true,
            members: {
              where: { userId },
              select: { role: true }
            }
          }
        }
      }
    });

    if (!task) {
      throw createError('Task not found', 404);
    }

    const hasAccess = 
      task.assigneeId === userId || 
      task.createdById === userId ||
      task.project.members.length > 0;

    if (!hasAccess) {
      throw createError('Access denied to task', 403);
    }

    const timeEntry = await prisma.timeEntry.create({
      data: {
        description: timeEntryData.description,
        hours: timeEntryData.hours,
        date: new Date(timeEntryData.date + 'T00:00:00.000Z'),
        taskId: timeEntryData.taskId,
        projectId: task.project.id,
        userId
      },
      include: {
        task: {
          select: {
            id: true,
            title: true,
            project: {
              select: {
                id: true,
                name: true
              }
            }
          }
        },
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true
          }
        }
      }
    });

    // Create notification for task assignee (if different from user)
    if (task.assigneeId && task.assigneeId !== userId) {
      try {
        const event = createWorklogEvent(timeEntry, task, (req as any).user);
        await publishNotification(event);
      } catch (error) {
        console.error('❌ Failed to create time entry notification:', error);
      }
    }

    // Emit socket event for real-time updates
    const io = req.app.get('io');
    io.to(`project-${task.project.id}`).emit('time-entry-created', { timeEntry });

    res.status(201).json({
      success: true,
      message: 'Time entry created successfully',
      data: { timeEntry }
    });
  } catch (error) {
    next(error);
  }
});

// Get time entry by ID
router.get('/:id', authenticateToken, async (req, res, next) => {
  try {
    const timeEntryId = req.params.id;
    const userId = (req as any).user.id;

    const timeEntry = await prisma.timeEntry.findUnique({
      where: { id: timeEntryId },
      include: {
        task: {
          select: {
            id: true,
            title: true,
            project: {
              select: {
                id: true,
                name: true,
                members: {
                  where: { userId },
                  select: { role: true }
                }
              }
            }
          }
        },
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true
          }
        }
      }
    });

    if (!timeEntry) {
      throw createError('Time entry not found', 404);
    }

    // Check if user has access to this time entry
    const hasAccess = 
      timeEntry.userId === userId ||
      timeEntry.task.project.members.length > 0;

    if (!hasAccess) {
      throw createError('Access denied to time entry', 403);
    }

    res.json({
      success: true,
      data: { timeEntry }
    });
  } catch (error) {
    next(error);
  }
});

// Update time entry
router.put('/:id', authenticateToken, async (req, res, next) => {
  try {
    const timeEntryId = req.params.id;
    const userId = (req as any).user.id;
    const updateData = updateTimeEntrySchema.parse(req.body);

    // Get current time entry to check permissions
    const currentTimeEntry = await prisma.timeEntry.findUnique({
      where: { id: timeEntryId },
      include: {
        task: {
          select: {
            id: true,
            project: {
              select: {
                id: true,
                members: {
                  where: { userId },
                  select: { role: true }
                }
              }
            }
          }
        }
      }
    });

    if (!currentTimeEntry) {
      throw createError('Time entry not found', 404);
    }

    // Only the creator or project members can update time entries
    const hasPermission = 
      currentTimeEntry.userId === userId ||
      currentTimeEntry.task.project.members.length > 0;

    if (!hasPermission) {
      throw createError('Insufficient permissions to update time entry', 403);
    }

    // Convert date string to Date object if provided
    if (updateData.date) {
      (updateData as any).date = new Date(updateData.date as string);
    }

    const timeEntry = await prisma.timeEntry.update({
      where: { id: timeEntryId },
      data: updateData,
      include: {
        task: {
          select: {
            id: true,
            title: true,
            project: {
              select: {
                id: true,
                name: true
              }
            }
          }
        },
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true
          }
        }
      }
    });

    // Emit socket event for real-time updates
    const io = req.app.get('io');
    io.to(`project-${timeEntry.task.project.id}`).emit('time-entry-updated', { timeEntry });

    res.json({
      success: true,
      message: 'Time entry updated successfully',
      data: { timeEntry }
    });
  } catch (error) {
    next(error);
  }
});

// Delete time entry
router.delete('/:id', authenticateToken, async (req, res, next) => {
  try {
    const timeEntryId = req.params.id;
    const userId = (req as any).user.id;

    const timeEntry = await prisma.timeEntry.findUnique({
      where: { id: timeEntryId },
      include: {
        task: {
          select: {
            id: true,
            project: {
              select: {
                id: true,
                members: {
                  where: { userId },
                  select: { role: true }
                }
              }
            }
          }
        }
      }
    });

    if (!timeEntry) {
      throw createError('Time entry not found', 404);
    }

    // Only the creator or project owners/managers can delete time entries
    const canDelete = 
      timeEntry.userId === userId ||
      timeEntry.task.project.members.some((member: any) => ['OWNER', 'MANAGER'].includes(member.role));

    if (!canDelete) {
      throw createError('Insufficient permissions to delete time entry', 403);
    }

    await prisma.timeEntry.delete({
      where: { id: timeEntryId }
    });

    // Emit socket event for real-time updates
    const io = req.app.get('io');
    io.to(`project-${timeEntry.task.project.id}`).emit('time-entry-deleted', { timeEntryId });

    res.json({
      success: true,
      message: 'Time entry deleted successfully'
    });
  } catch (error) {
    next(error);
  }
});

// Get time tracking summary
router.get('/summary', authenticateToken, async (req, res, next) => {
  try {
    const userId = (req as any).user.id;
    const { projectId, startDate, endDate } = req.query;

    const where: any = {
      userId: userId
    };

    if (startDate || endDate) {
      where.date = {};
      if (startDate) {
        where.date.gte = new Date(startDate as string);
      }
      if (endDate) {
        where.date.lte = new Date(endDate as string);
      }
    }

    const timeEntries = await prisma.timeEntry.findMany({
      where,
      include: {
        task: {
          select: {
            id: true,
            title: true,
            project: {
              select: {
                id: true,
                name: true
              }
            }
          }
        }
      }
    });

    // Filter by project if specified
    let filteredEntries = timeEntries;
    if (projectId) {
      filteredEntries = timeEntries.filter((entry: any) => entry.task.project.id === projectId);
    }

    // Calculate summary statistics
    const totalHours = filteredEntries.reduce((sum: number, entry: any) => sum + entry.hours, 0);
    const totalTasks = new Set(filteredEntries.map((entry: any) => entry.taskId)).size;
    const totalProjects = new Set(filteredEntries.map((entry: any) => entry.task.project.id)).size;

    // Group by project
    const projectSummary = filteredEntries.reduce((acc: any, entry: any) => {
      const projectId = entry.task.project.id;
      const projectName = entry.task.project.name;
      
      if (!acc[projectId]) {
        acc[projectId] = {
          projectId,
          projectName,
          totalHours: 0,
          taskCount: new Set()
        };
      }
      
      acc[projectId].totalHours += entry.hours;
      acc[projectId].taskCount.add(entry.taskId);
      
      return acc;
    }, {} as any);

    // Convert taskCount from Set to number
    Object.values(projectSummary).forEach((project: any) => {
      project.taskCount = project.taskCount.size;
    });

    res.json({
      success: true,
      data: {
        summary: {
          totalHours,
          totalTasks,
          totalProjects,
          projectSummary: Object.values(projectSummary)
        }
      }
    });
  } catch (error) {
    next(error);
  }
});

export default router; 