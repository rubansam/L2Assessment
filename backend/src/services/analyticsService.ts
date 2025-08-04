import { PrismaClient } from '@prisma/client';
import redisClient from '../config/redis';

const prisma = new PrismaClient();

// Redis cache keys
const CACHE_KEYS = {
  PROJECT_ANALYTICS: 'analytics:project:',
  USER_ANALYTICS: 'analytics:user:',
  OVERALL_ANALYTICS: 'analytics:overall',
  USER_LEADERBOARD: 'analytics:leaderboard',
  PROJECT_PROGRESS: 'analytics:project:progress:',
  CACHE_TTL: 300, // 5 minutes
};

// Cache helper functions
const getCachedData = async (key: string) => {
  try {
    const cached = await redisClient.get(key);
    return cached ? JSON.parse(cached) : null;
  } catch (error) {
    console.error('Redis get error:', error);
    return null;
  }
};

const setCachedData = async (key: string, data: any, ttl: number = CACHE_KEYS.CACHE_TTL) => {
  try {
    await redisClient.setEx(key, ttl, JSON.stringify(data));
  } catch (error) {
    console.error('Redis set error:', error);
  }
};

const invalidateCache = async (pattern: string) => {
  try {
    const keys = await redisClient.keys(pattern);
    if (keys.length > 0) {
      await redisClient.del(keys);
    }
  } catch (error) {
    console.error('Redis invalidate error:', error);
  }
};

// Analytics functions
export const getProjectAnalytics = async (projectId: string) => {
  const cacheKey = `${CACHE_KEYS.PROJECT_ANALYTICS}${projectId}`;
  
  // Try to get from cache first
  const cached = await getCachedData(cacheKey);
  if (cached) return cached;

  // Calculate analytics
  const [
    totalTasks,
    completedTasks,
    inProgressTasks,
    pendingTasks,
    totalHours,
    estimatedHours,
    timeEntries,
    tasksByMonth,
    tasksByStatus,
    tasksByPriority
  ] = await Promise.all([
    prisma.task.count({ where: { projectId } }),
    prisma.task.count({ where: { projectId, status: 'COMPLETED' } }),
    prisma.task.count({ where: { projectId, status: 'IN_PROGRESS' } }),
    prisma.task.count({ where: { projectId, status: 'TODO' } }),
    prisma.timeEntry.aggregate({
      where: { projectId },
      _sum: { hours: true }
    }),
    prisma.task.aggregate({
      where: { projectId },
      _sum: { estimatedHours: true }
    }),
    prisma.timeEntry.findMany({
      where: { projectId },
      include: {
        user: { select: { firstName: true, lastName: true } },
        task: { select: { title: true, status: true } }
      },
      orderBy: { date: 'desc' },
      take: 10
    }),
    prisma.task.groupBy({
      by: ['createdAt'],
      where: { projectId },
      _count: { id: true }
    }),
    prisma.task.groupBy({
      by: ['status'],
      where: { projectId },
      _count: { id: true }
    }),
    prisma.task.groupBy({
      by: ['priority'],
      where: { projectId },
      _count: { id: true }
    })
  ]);

  const progress = totalTasks > 0 ? (completedTasks / totalTasks) * 100 : 0;
  const actualHours = totalHours._sum.hours || 0;
  const estimated = estimatedHours._sum.estimatedHours || 0;
  const variance = estimated > 0 ? ((actualHours - estimated) / estimated) * 100 : 0;

  const analytics = {
    projectId,
    totalTasks,
    completedTasks,
    inProgressTasks,
    pendingTasks,
    progress: Math.round(progress * 100) / 100,
    totalHours: actualHours,
    estimatedHours: estimated,
    variance: Math.round(variance * 100) / 100,
    timeEntries: timeEntries.map(entry => ({
      id: entry.id,
      description: entry.description,
      hours: entry.hours,
      date: entry.date,
      billable: entry.billable,
      user: entry.user,
      task: entry.task
    })),
    tasksByMonth: tasksByMonth.reduce((acc, item) => {
      const month = new Date(item.createdAt).toISOString().slice(0, 7);
      acc[month] = (acc[month] || 0) + item._count.id;
      return acc;
    }, {} as Record<string, number>),
    tasksByStatus: tasksByStatus.reduce((acc, item) => {
      acc[item.status] = item._count.id;
      return acc;
    }, {} as Record<string, number>),
    tasksByPriority: tasksByPriority.reduce((acc, item) => {
      acc[item.priority] = item._count.id;
      return acc;
    }, {} as Record<string, number>)
  };

  // Cache the result
  await setCachedData(cacheKey, analytics);
  return analytics;
};

export const getUserAnalytics = async (userId: string) => {
  const cacheKey = `${CACHE_KEYS.USER_ANALYTICS}${userId}`;
  
  const cached = await getCachedData(cacheKey);
  if (cached) return cached;

  const [
    totalHours,
    totalTasks,
    completedTasks,
    timeEntries,
    hoursByMonth,
    hoursByProject,
    hoursByTask
  ] = await Promise.all([
    prisma.timeEntry.aggregate({
      where: { userId },
      _sum: { hours: true }
    }),
    prisma.task.count({ where: { assigneeId: userId } }),
    prisma.task.count({ where: { assigneeId: userId, status: 'COMPLETED' } }),
    prisma.timeEntry.findMany({
      where: { userId },
      include: {
        project: { select: { name: true } },
        task: { select: { title: true, status: true } }
      },
      orderBy: { date: 'desc' },
      take: 20
    }),
    prisma.timeEntry.groupBy({
      by: ['date'],
      where: { userId },
      _sum: { hours: true }
    }),
    prisma.timeEntry.groupBy({
      by: ['projectId'],
      where: { userId },
      _sum: { hours: true }
    }),
    prisma.timeEntry.groupBy({
      by: ['taskId'],
      where: { userId },
      _sum: { hours: true }
    })
  ]);

  const analytics = {
    userId,
    totalHours: totalHours._sum.hours || 0,
    totalTasks,
    completedTasks,
    completionRate: totalTasks > 0 ? (completedTasks / totalTasks) * 100 : 0,
    timeEntries: timeEntries.map(entry => ({
      id: entry.id,
      description: entry.description,
      hours: entry.hours,
      date: entry.date,
      billable: entry.billable,
      project: entry.project,
      task: entry.task
    })),
    hoursByMonth: hoursByMonth.reduce((acc, item) => {
      const month = new Date(item.date).toISOString().slice(0, 7);
      acc[month] = (acc[month] || 0) + (item._sum.hours || 0);
      return acc;
    }, {} as Record<string, number>),
    hoursByProject: hoursByProject,
    hoursByTask: hoursByTask
  };

  await setCachedData(cacheKey, analytics);
  return analytics;
};

export const getUserLeaderboard = async () => {
  const cacheKey = CACHE_KEYS.USER_LEADERBOARD;
  
  const cached = await getCachedData(cacheKey);
  if (cached) return cached;

  const leaderboard = await prisma.timeEntry.groupBy({
    by: ['userId'],
    _sum: { hours: true },
    _count: { id: true }
  });

  const userDetails = await Promise.all(
    leaderboard.map(async (entry) => {
      const user = await prisma.user.findUnique({
        where: { id: entry.userId },
        select: { firstName: true, lastName: true, email: true, role: true }
      });
      
      const completedTasks = await prisma.task.count({
        where: { assigneeId: entry.userId, status: 'COMPLETED' }
      });

      return {
        userId: entry.userId,
        user,
        totalHours: entry._sum.hours || 0,
        totalEntries: entry._count.id,
        completedTasks,
        averageHoursPerEntry: entry._count.id > 0 ? (entry._sum.hours || 0) / entry._count.id : 0
      };
    })
  );

  const sortedLeaderboard = userDetails
    .sort((a, b) => b.totalHours - a.totalHours)
    .map((user, index) => ({ ...user, rank: index + 1 }));

  await setCachedData(cacheKey, sortedLeaderboard);
  return sortedLeaderboard;
};

export const getOverallAnalytics = async () => {
  const cacheKey = CACHE_KEYS.OVERALL_ANALYTICS;
  
  const cached = await getCachedData(cacheKey);
  if (cached) return cached;

  const [
    totalProjects,
    activeProjects,
    totalTasks,
    completedTasks,
    totalHours,
    totalUsers,
    projectsByStatus,
    tasksByStatus,
    hoursByMonth
  ] = await Promise.all([
    prisma.project.count(),
    prisma.project.count({ where: { status: 'ACTIVE' } }),
    prisma.task.count(),
    prisma.task.count({ where: { status: 'COMPLETED' } }),
    prisma.timeEntry.aggregate({ _sum: { hours: true } }),
    prisma.user.count(),
    prisma.project.groupBy({
      by: ['status'],
      _count: { id: true }
    }),
    prisma.task.groupBy({
      by: ['status'],
      _count: { id: true }
    }),
    prisma.timeEntry.groupBy({
      by: ['date'],
      _sum: { hours: true }
    })
  ]);

  const analytics = {
    totalProjects,
    activeProjects,
    totalTasks,
    completedTasks,
    totalHours: totalHours._sum.hours || 0,
    totalUsers,
    overallProgress: totalTasks > 0 ? (completedTasks / totalTasks) * 100 : 0,
    projectsByStatus: projectsByStatus.reduce((acc, item) => {
      acc[item.status] = item._count.id;
      return acc;
    }, {} as Record<string, number>),
    tasksByStatus: tasksByStatus.reduce((acc, item) => {
      acc[item.status] = item._count.id;
      return acc;
    }, {} as Record<string, number>),
    hoursByMonth: hoursByMonth.reduce((acc, item) => {
      const month = new Date(item.date).toISOString().slice(0, 7);
      acc[month] = (acc[month] || 0) + (item._sum.hours || 0);
      return acc;
    }, {} as Record<string, number>)
  };

  await setCachedData(cacheKey, analytics);
  return analytics;
};

// Cache invalidation functions
export const invalidateProjectCache = async (projectId: string) => {
  await invalidateCache(`${CACHE_KEYS.PROJECT_ANALYTICS}${projectId}`);
  await invalidateCache(CACHE_KEYS.OVERALL_ANALYTICS);
  await invalidateCache(CACHE_KEYS.USER_LEADERBOARD);
};

export const invalidateUserCache = async (userId: string) => {
  await invalidateCache(`${CACHE_KEYS.USER_ANALYTICS}${userId}`);
  await invalidateCache(CACHE_KEYS.USER_LEADERBOARD);
  await invalidateCache(CACHE_KEYS.OVERALL_ANALYTICS);
};

export const invalidateAllAnalytics = async () => {
  await invalidateCache('analytics:*');
}; 