import { Router } from 'express';
import { z } from 'zod';
import { PrismaClient } from '@prisma/client';
import { createError } from '../middleware/errorHandler';
import { authenticateToken, requireRole } from '../middleware/auth';
import {
  getProjectAnalytics,
  getUserAnalytics,
  getUserLeaderboard,
  getOverallAnalytics,
  invalidateProjectCache,
  invalidateUserCache,
  invalidateAllAnalytics
} from '../services/analyticsService';

const router = Router();
const prisma = new PrismaClient();

// Get overall analytics (Admin only)
router.get('/overall', authenticateToken, requireRole(['ADMIN']), async (req, res, next) => {
  try {
    const analytics = await getOverallAnalytics();
    
    res.json({
      success: true,
      data: { analytics }
    });
  } catch (error) {
    next(error);
  }
});

// Get project analytics
router.get('/project/:projectId', authenticateToken, async (req, res, next) => {
  try {
    const { projectId } = req.params;
    const userId = (req as any).user.id;
    const userRole = (req as any).user.role;

    // Check if user has access to this project
    if (userRole !== 'ADMIN') {
      const projectMember = await prisma.projectMember.findFirst({
        where: {
          projectId,
          userId
        }
      });

      if (!projectMember) {
        throw createError('Access denied to project analytics', 403);
      }
    }

    const analytics = await getProjectAnalytics(projectId);
    
    res.json({
      success: true,
      data: { analytics }
    });
  } catch (error) {
    next(error);
  }
});

// Get user analytics
router.get('/user/:userId', authenticateToken, async (req, res, next) => {
  try {
    const { userId } = req.params;
    const currentUserId = (req as any).user.id;
    const userRole = (req as any).user.role;

    // Users can only see their own analytics, admins can see all
    if (userRole !== 'ADMIN' && userId !== currentUserId) {
      throw createError('Access denied to user analytics', 403);
    }

    const analytics = await getUserAnalytics(userId);
    
    res.json({
      success: true,
      data: { analytics }
    });
  } catch (error) {
    next(error);
  }
});

// Get current user analytics
router.get('/user/me', authenticateToken, async (req, res, next) => {
  try {
    const userId = (req as any).user.id;
    const analytics = await getUserAnalytics(userId);
    
    res.json({
      success: true,
      data: { analytics }
    });
  } catch (error) {
    next(error);
  }
});

// Get user leaderboard (Admin only)
router.get('/leaderboard', authenticateToken, requireRole(['ADMIN']), async (req, res, next) => {
  try {
    const leaderboard = await getUserLeaderboard();
    
    res.json({
      success: true,
      data: { leaderboard }
    });
  } catch (error) {
    next(error);
  }
});

// Get project progress for real-time updates
router.get('/project/:projectId/progress', authenticateToken, async (req, res, next) => {
  try {
    const { projectId } = req.params;
    const userId = (req as any).user.id;
    const userRole = (req as any).user.role;

    // Check if user has access to this project
    if (userRole !== 'ADMIN') {
      const projectMember = await prisma.projectMember.findFirst({
        where: {
          projectId,
          userId
        }
      });

      if (!projectMember) {
        throw createError('Access denied to project progress', 403);
      }
    }

    const analytics = await getProjectAnalytics(projectId);
    
    // Return only progress-related data for real-time updates
    const progress = {
      projectId,
      totalTasks: analytics.totalTasks,
      completedTasks: analytics.completedTasks,
      inProgressTasks: analytics.inProgressTasks,
      pendingTasks: analytics.pendingTasks,
      progress: analytics.progress,
      totalHours: analytics.totalHours,
      estimatedHours: analytics.estimatedHours,
      variance: analytics.variance
    };
    
    res.json({
      success: true,
      data: { progress }
    });
  } catch (error) {
    next(error);
  }
});

// Get user performance metrics
router.get('/user/:userId/performance', authenticateToken, async (req, res, next) => {
  try {
    const { userId } = req.params;
    const currentUserId = (req as any).user.id;
    const userRole = (req as any).user.role;

    // Users can only see their own performance, admins can see all
    if (userRole !== 'ADMIN' && userId !== currentUserId) {
      throw createError('Access denied to user performance', 403);
    }

    const analytics = await getUserAnalytics(userId);
    
    // Return only performance-related data
    const performance = {
      userId,
      totalHours: analytics.totalHours,
      totalTasks: analytics.totalTasks,
      completedTasks: analytics.completedTasks,
      completionRate: analytics.completionRate,
      hoursByMonth: analytics.hoursByMonth,
      recentTimeEntries: analytics.timeEntries.slice(0, 5)
    };
    
    res.json({
      success: true,
      data: { performance }
    });
  } catch (error) {
    next(error);
  }
});

// Get time tracking trends
router.get('/trends', authenticateToken, requireRole(['ADMIN']), async (req, res, next) => {
  try {
    const { period = 'month' } = req.query;
    
    // Get time entries grouped by date for the specified period
    const timeEntries = await prisma.timeEntry.groupBy({
      by: ['date'],
      _sum: { hours: true },
      _count: { id: true },
      orderBy: { date: 'desc' },
      take: period === 'week' ? 7 : period === 'month' ? 30 : 90
    });

    const trends = timeEntries.map(entry => ({
      date: entry.date,
      totalHours: entry._sum.hours || 0,
      entryCount: entry._count.id
    }));

    res.json({
      success: true,
      data: { trends }
    });
  } catch (error) {
    next(error);
  }
});

// Get billable vs non-billable analytics
router.get('/billable', authenticateToken, requireRole(['ADMIN']), async (req, res, next) => {
  try {
    const [billableHours, nonBillableHours, billableTasks, nonBillableTasks] = await Promise.all([
      prisma.timeEntry.aggregate({
        where: { billable: true } as any,
        _sum: { hours: true }
      }),
      prisma.timeEntry.aggregate({
        where: { billable: false } as any,
        _sum: { hours: true }
      }),
      prisma.task.count({ where: { billable: true } as any }),
      prisma.task.count({ where: { billable: false } as any })
    ]);

    const billableHoursSum = billableHours._sum?.hours || 0;
    const nonBillableHoursSum = nonBillableHours._sum?.hours || 0;
    const totalHoursSum = billableHoursSum + nonBillableHoursSum;

    const billableAnalytics = {
      billableHours: billableHoursSum,
      nonBillableHours: nonBillableHoursSum,
      billableTasks,
      nonBillableTasks,
      totalHours: totalHoursSum,
      billablePercentage: totalHoursSum > 0 ? (billableHoursSum / totalHoursSum) * 100 : 0
    };

    res.json({
      success: true,
      data: { billableAnalytics }
    });
  } catch (error) {
    next(error);
  }
});

// Cache management endpoints (Admin only)
router.post('/cache/clear', authenticateToken, requireRole(['ADMIN']), async (req, res, next) => {
  try {
    const { type, id } = req.body;
    
    if (type === 'project' && id) {
      await invalidateProjectCache(id);
    } else if (type === 'user' && id) {
      await invalidateUserCache(id);
    } else {
      await invalidateAllAnalytics();
    }
    
    res.json({
      success: true,
      message: 'Cache cleared successfully'
    });
  } catch (error) {
    next(error);
  }
});

export default router; 