import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { createError } from '../middleware/errorHandler';
import { authenticateToken } from '../middleware/auth';

const router = Router();
const prisma = new PrismaClient();

// Get dashboard data
router.get('/', authenticateToken, async (req, res, next) => {
  try {
    const userId = (req as any).user.id;
    const userRole = (req as any).user.role;

    let projectWhere: any = {};
    let taskWhere: any = {};

    // Role-based filtering
    if (userRole === 'ADMIN') {
      // Admin can see all projects and tasks
      projectWhere = {};
      taskWhere = {};
    } else {
      // Non-admin users can only see projects they're members of
      projectWhere.members = {
        some: {
          userId: userId
        }
      };
      
      // And tasks in those projects or assigned to them
      taskWhere.OR = [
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

    // Get active projects
    const activeProjects = await prisma.project.findMany({
      where: {
        ...projectWhere,
        status: 'ACTIVE'
      },
      include: {
        creator: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true
          }
        },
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
        },
        _count: {
          select: {
            tasks: true,
            milestones: true
          }
        }
      },
      orderBy: { createdAt: 'desc' },
      take: 5
    });

    // Get all tasks
    const allTasks = await prisma.task.findMany({
      where: taskWhere,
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
      },
      orderBy: { createdAt: 'desc' },
      take: 10
    });

    // Get completed tasks
    const completedTasks = await prisma.task.findMany({
      where: {
        ...taskWhere,
        status: 'COMPLETED'
      },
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
      },
      orderBy: { updatedAt: 'desc' },
      take: 5
    });

    // Get tasks by status
    const tasksByStatus = await prisma.task.groupBy({
      by: ['status'],
      where: taskWhere,
      _count: {
        status: true
      }
    });

    // Calculate totals
    const totalActiveProjects = await prisma.project.count({
      where: {
        ...projectWhere,
        status: 'ACTIVE'
      }
    });

    const totalTasks = await prisma.task.count({
      where: taskWhere
    });

    const completedTasksCount = await prisma.task.count({
      where: {
        ...taskWhere,
        status: 'COMPLETED'
      }
    });

    const pendingTasks = totalTasks - completedTasksCount;

    // Format tasks by status
    const tasksByStatusFormatted = {
      TODO: tasksByStatus.find(t => t.status === 'TODO')?._count.status || 0,
      IN_PROGRESS: tasksByStatus.find(t => t.status === 'IN_PROGRESS')?._count.status || 0,
      ON_HOLD: tasksByStatus.find(t => t.status === 'ON_HOLD' as any)?._count.status || 0,
      COMPLETED: tasksByStatus.find(t => t.status === 'COMPLETED' as any)?._count.status || 0,
    };

    res.json({
      success: true,
      data: {
        stats: {
          totalActiveProjects,
          totalTasks,
          completedTasks: completedTasksCount,
          pendingTasks,
          tasksByStatus: tasksByStatusFormatted
        },
        activeProjects,
        recentTasks: allTasks,
        tasksByStatus: {
          TODO: allTasks.filter(task => task.status === 'TODO'),
          IN_PROGRESS: allTasks.filter(task => task.status === 'IN_PROGRESS'),
          ON_HOLD: allTasks.filter(task => task.status === 'ON_HOLD'),
          COMPLETED: allTasks.filter(task => task.status === 'COMPLETED')
        }
      }
    });
  } catch (error) {
    next(error);
  }
});

export default router; 