import { Router } from 'express';
import { z } from 'zod';
import { PrismaClient } from '@prisma/client';
import { createError } from '../middleware/errorHandler';
import { requireProjectAccess } from '../middleware/auth';
import { invalidateProjectCache, invalidateUserCache } from '../services/analyticsService';
import { triggerWorklogNotification } from '../middleware/prismaNotifications';

const router = Router();
const prisma = new PrismaClient();

// Validation schemas
const createTimeEntrySchema = z.object({
  taskId: z.string().min(1, 'Task ID is required'),
  projectId: z.string().min(1, 'Project ID is required'),
  description: z.string().min(1, 'Description is required'),
  hours: z.coerce.number().positive('Hours must be positive').max(24, 'Hours cannot exceed 24'),
  date: z.string().min(1, 'Date is required'),
  startTime: z.string().optional(),
  endTime: z.string().optional(),
  billable: z.boolean().default(true),
  category: z.enum(['DEVELOPMENT', 'TESTING', 'DESIGN', 'MEETING', 'DOCUMENTATION', 'OTHER']).default('DEVELOPMENT')
});

const updateTimeEntrySchema = z.object({
  description: z.string().min(1, 'Description is required').optional(),
  hours: z.coerce.number().positive('Hours must be positive').max(24, 'Hours cannot exceed 24').optional(),
  date: z.string().min(1, 'Date is required').optional(),
  startTime: z.string().optional(),
  endTime: z.string().optional(),
  billable: z.boolean().optional(),
  category: z.enum(['DEVELOPMENT', 'TESTING', 'DESIGN', 'MEETING', 'DOCUMENTATION', 'OTHER']).optional()
});

const bulkTimeEntrySchema = z.object({
  entries: z.array(z.object({
    taskId: z.string(),
    description: z.string(),
    hours: z.coerce.number().positive().max(24),
    date: z.string(),
    category: z.enum(['DEVELOPMENT', 'TESTING', 'DESIGN', 'MEETING', 'DOCUMENTATION', 'OTHER']).default('DEVELOPMENT')
  }))
});

// Get time tracking summary for dashboard
router.get('/summary', async (req, res, next) => {
  try {
    const userId = (req as any).user.id;
    const { startDate, endDate, projectId } = req.query;

    const where: any = {
      userId,
      date: {}
    };

    if (startDate) {
      where.date.gte = new Date(startDate as string);
    }
    if (endDate) {
      where.date.lte = new Date(endDate as string);
    }
    if (projectId) {
      where.projectId = projectId;
    }

    // Get time tracking summary
    const summary = await prisma.timeEntry.groupBy({
      by: ['projectId'] as any,
      where,
      _sum: {
        hours: true
      },
      _count: {
        id: true
      }
    });

    // Get project details for summary
    const projectIds = summary.map((s: any) => s.projectId);
    const projects = await prisma.project.findMany({
      where: { id: { in: projectIds } },
      select: { id: true, name: true }
    });

    const summaryWithProjects = summary.map((s: any) => {
      const project = projects.find(p => p.id === s.projectId);
      return {
        projectId: s.projectId,
        projectName: project?.name || 'Unknown Project',
        totalHours: s._sum?.hours || 0,
        entryCount: s._count?.id || 0
      };
    });

    // Get total hours
    const totalHours = await prisma.timeEntry.aggregate({
      where,
      _sum: { hours: true }
    });

    res.json({
      success: true,
      data: {
        summary: summaryWithProjects,
        totalHours: totalHours._sum.hours || 0,
        totalEntries: summary.reduce((acc, s: any) => acc + (s._count?.id || 0), 0)
      }
    });
  } catch (error) {
    next(error);
  }
});

// Get time entries with pagination and filtering
router.get('/', async (req, res, next) => {
  try {
    const userId = (req as any).user.id;
    const userRole = (req as any).user.role;
    const { 
      page = 1, 
      limit = 20, 
      projectId, 
      taskId, 
      startDate, 
      endDate, 
      category,
      billable 
    } = req.query;

    const skip = (Number(page) - 1) * Number(limit);
    
    let where: any = {};

    // Role-based filtering
    if (userRole === 'ADMIN') {
      // Admin can see all time entries
      where = {};
    } else {
      // Non-admin users can only see their own time entries
      where.userId = userId;
    }

    // Additional filters
    if (projectId) where.projectId = projectId;
    if (taskId) where.taskId = taskId;
    if (category) where.category = category;
    if (billable !== undefined) where.billable = billable === 'true';
    
    if (startDate || endDate) {
      where.date = {};
      if (startDate) where.date.gte = new Date(startDate as string);
      if (endDate) where.date.lte = new Date(endDate as string);
    }

    // Get time entries with related data
    const [timeEntries, total] = await Promise.all([
      prisma.timeEntry.findMany({
        where,
        include: {
          task: {
            select: {
              id: true,
              title: true,
              estimatedHours: true,
              status: true
            }
          },
          project: {
            select: {
              id: true,
              name: true
            }
          }
        } as any,
        orderBy: { date: 'desc' },
        skip,
        take: Number(limit)
      }),
      prisma.timeEntry.count({ where })
    ]);

    // Calculate estimation vs actual for each entry
    const entriesWithEstimation = timeEntries.map((entry: any) => ({
      ...entry,
      estimation: entry.task?.estimatedHours || 0,
      variance: (entry.task?.estimatedHours || 0) - entry.hours,
      variancePercentage: entry.task?.estimatedHours 
        ? ((entry.task.estimatedHours - entry.hours) / entry.task.estimatedHours) * 100 
        : 0
    }));

    res.json({
      success: true,
      data: {
        timeEntries: entriesWithEstimation,
        pagination: {
          page: Number(page),
          limit: Number(limit),
          total,
          pages: Math.ceil(total / Number(limit))
        }
      }
    });
  } catch (error) {
    next(error);
  }
});

// Create single time entry
router.post('/', requireProjectAccess, async (req, res, next) => {
  try {
    const userId = (req as any).user.id;
    const timeData = createTimeEntrySchema.parse(req.body);

    // Validate task belongs to project
    const task = await prisma.task.findFirst({
      where: {
        id: timeData.taskId,
        projectId: timeData.projectId
      }
    });

    if (!task) {
      throw createError('Task not found in specified project', 404);
    }

    const timeEntry = await prisma.timeEntry.create({
      data: {
        description: timeData.description,
        hours: timeData.hours,
        date: new Date(timeData.date),
        startTime: timeData.startTime,
        endTime: timeData.endTime,
        billable: timeData.billable,
        category: timeData.category,
        taskId: timeData.taskId,
        projectId: timeData.projectId,
        userId
      } as any,
      include: {
        task: {
          select: {
            id: true,
            title: true,
            estimatedHours: true
          }
        },
        project: {
          select: {
            id: true,
            name: true
          }
        }
      } as any
    });

    // Update task's actual hours
    await prisma.task.update({
      where: { id: timeData.taskId },
      data: {
        actualHours: {
          increment: timeData.hours
        }
      } as any
    });

    // Trigger notification for worklog
    await triggerWorklogNotification(prisma, timeEntry);

    // Invalidate analytics cache
    await invalidateProjectCache(timeData.projectId);
    await invalidateUserCache(userId);

    res.status(201).json({
      success: true,
      message: 'Time entry created successfully',
      data: { timeEntry }
    });
  } catch (error) {
    next(error);
  }
});

// Create bulk time entries
router.post('/bulk', requireProjectAccess, async (req, res, next) => {
  try {
    const userId = (req as any).user.id;
    const { entries } = bulkTimeEntrySchema.parse(req.body);

    // Validate all tasks belong to the same project
    const taskIds = entries.map(e => e.taskId);
    const tasks = await prisma.task.findMany({
      where: { id: { in: taskIds } },
      select: { id: true, projectId: true }
    });

    if (tasks.length !== taskIds.length) {
      throw createError('Some tasks not found', 404);
    }

    const projectIds = [...new Set(tasks.map(t => t.projectId))];
    if (projectIds.length > 1) {
      throw createError('All tasks must belong to the same project', 400);
    }

    const projectId = projectIds[0];

    // Create time entries in transaction
    const result = await prisma.$transaction(async (tx) => {
      const createdEntries = [];
      
      for (const entry of entries) {
        const timeEntry = await tx.timeEntry.create({
          data: {
            description: entry.description,
            hours: entry.hours,
            date: new Date(entry.date),
            category: entry.category,
            billable: true,
            taskId: entry.taskId,
            projectId,
            userId
          }
        });

        // Update task's actual hours
        await tx.task.update({
          where: { id: entry.taskId },
          data: {
            actualHours: {
              increment: entry.hours
            }
          }
        });

        createdEntries.push(timeEntry);
      }

      return createdEntries;
    });

    res.status(201).json({
      success: true,
      message: `${result.length} time entries created successfully`,
      data: { timeEntries: result }
    });
  } catch (error) {
    next(error);
  }
});

// Update time entry
router.put('/:id', async (req, res, next) => {
  try {
    const timeEntryId = req.params.id;
    const userId = (req as any).user.id;
    const updateData = updateTimeEntrySchema.parse(req.body);

    // Get current time entry
    const currentEntry = await prisma.timeEntry.findUnique({
      where: { id: timeEntryId },
      include: { 
        task: true,
        project: {
          select: { id: true }
        }
      }
    });

    if (!currentEntry) {
      throw createError('Time entry not found', 404);
    }

    if (currentEntry.userId !== userId) {
      throw createError('Access denied', 403);
    }

    // Calculate hours difference for task update
    const hoursDifference = updateData.hours ? updateData.hours - currentEntry.hours : 0;

    const timeEntry = await prisma.timeEntry.update({
      where: { id: timeEntryId },
      data: {
        ...updateData,
        date: updateData.date ? new Date(updateData.date) : undefined
      },
      include: {
        task: {
          select: {
            id: true,
            title: true,
            estimatedHours: true
          }
        },
        project: {
          select: {
            id: true,
            name: true
          }
        }
      } as any
    });

    // Update task's actual hours if hours changed
    if (hoursDifference !== 0) {
      await prisma.task.update({
        where: { id: currentEntry.taskId },
        data: {
          actualHours: {
            increment: hoursDifference
          }
        }
      });
    }

    // Invalidate analytics cache
    await invalidateProjectCache(currentEntry.projectId);
    await invalidateUserCache(userId);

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
router.delete('/:id', async (req, res, next) => {
  try {
    const timeEntryId = req.params.id;
    const userId = (req as any).user.id;

    const timeEntry = await prisma.timeEntry.findUnique({
      where: { id: timeEntryId }
    });

    if (!timeEntry) {
      throw createError('Time entry not found', 404);
    }

    if (timeEntry.userId !== userId) {
      throw createError('Access denied', 403);
    }

    // Update task's actual hours
    await prisma.task.update({
      where: { id: timeEntry.taskId },
      data: {
        actualHours: {
          decrement: timeEntry.hours
        }
      }
    });

    await prisma.timeEntry.delete({
      where: { id: timeEntryId }
    });

    // Invalidate analytics cache
    await invalidateProjectCache(timeEntry.projectId);
    await invalidateUserCache(userId);

    res.json({
      success: true,
      message: 'Time entry deleted successfully'
    });
  } catch (error) {
    next(error);
  }
});

// Get project time tracking analytics
router.get('/analytics/project/:projectId', async (req, res, next) => {
  try {
    const projectId = req.params.projectId;
    const userId = (req as any).user.id;
    const { startDate, endDate } = req.query;

    // Check project access
    const projectMember = await prisma.projectMember.findFirst({
      where: {
        projectId,
        userId
      }
    });

    if (!projectMember && (req as any).user.role !== 'ADMIN') {
      throw createError('Access denied to project', 403);
    }

    const where: any = { projectId };
    if (startDate || endDate) {
      where.date = {};
      if (startDate) where.date.gte = new Date(startDate as string);
      if (endDate) where.date.lte = new Date(endDate as string);
    }

    // Get analytics data
    const [totalHours, hoursByUser, hoursByTask, hoursByCategory, estimationVsActual] = await Promise.all([
      // Total hours
      prisma.timeEntry.aggregate({
        where,
        _sum: { hours: true }
      }),
      
      // Hours by user
      prisma.timeEntry.groupBy({
        by: ['userId'],
        where,
        _sum: { hours: true },
        _count: { id: true }
      }),
      
      // Hours by task
      prisma.timeEntry.groupBy({
        by: ['taskId'],
        where,
        _sum: { hours: true }
      }),
      
      // Hours by category
      prisma.timeEntry.groupBy({
        by: ['category'],
        where,
        _sum: { hours: true }
      }),
      
      // Estimation vs actual
      prisma.task.findMany({
        where: { projectId },
        select: {
          id: true,
          title: true,
          estimatedHours: true,
          actualHours: true,
          status: true
        }
      })
    ]);

    // Get user details
    const userIds = hoursByUser.map(h => h.userId);
    const users = await prisma.user.findMany({
      where: { id: { in: userIds } },
      select: { id: true, firstName: true, lastName: true, email: true }
    });

    // Get task details
    const taskIds = hoursByTask.map(h => h.taskId);
    const tasks = await prisma.task.findMany({
      where: { id: { in: taskIds } },
      select: { id: true, title: true, estimatedHours: true }
    });

    const analytics = {
      totalHours: totalHours._sum.hours || 0,
      hoursByUser: hoursByUser.map(h => {
        const user = users.find(u => u.id === h.userId);
        return {
          userId: h.userId,
          userName: user ? `${user.firstName} ${user.lastName}` : 'Unknown User',
          userEmail: user?.email,
          totalHours: h._sum.hours || 0,
          entryCount: h._count.id
        };
      }),
      hoursByTask: hoursByTask.map(h => {
        const task = tasks.find(t => t.id === h.taskId);
        return {
          taskId: h.taskId,
          taskTitle: task?.title || 'Unknown Task',
          estimatedHours: task?.estimatedHours || 0,
          actualHours: h._sum.hours || 0,
          variance: (task?.estimatedHours || 0) - (h._sum.hours || 0),
          variancePercentage: task?.estimatedHours 
            ? ((task.estimatedHours - (h._sum.hours || 0)) / task.estimatedHours) * 100 
            : 0
        };
      }),
      hoursByCategory: hoursByCategory.map(h => ({
        category: h.category,
        totalHours: h._sum.hours || 0
      })),
      estimationVsActual: estimationVsActual.map(task => ({
        taskId: task.id,
        taskTitle: task.title,
        estimatedHours: task.estimatedHours || 0,
        actualHours: task.actualHours || 0,
        variance: (task.estimatedHours || 0) - (task.actualHours || 0),
        variancePercentage: task.estimatedHours 
          ? ((task.estimatedHours - (task.actualHours || 0)) / task.estimatedHours) * 100 
          : 0,
        status: task.status
      }))
    };

    res.json({
      success: true,
      data: analytics
    });
  } catch (error) {
    next(error);
  }
});

export default router; 