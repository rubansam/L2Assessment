import { Router } from 'express';
import { z } from 'zod';
import { PrismaClient } from '@prisma/client';
import { createError } from '../middleware/errorHandler';
import { authenticateToken, requireRole } from '../middleware/auth';
import bcrypt from 'bcryptjs';
import { invalidateUserCache, invalidateAllAnalytics } from '../services/analyticsService';

const router = Router();
const prisma = new PrismaClient();

// Validation schemas
const updateProfileSchema = z.object({
  firstName: z.string().min(1, 'First name is required').optional(),
  lastName: z.string().min(1, 'Last name is required').optional(),
  avatar: z.string().optional()
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z.string().min(6, 'New password must be at least 6 characters'),
  confirmPassword: z.string().min(1, 'Password confirmation is required')
}).refine((data) => data.newPassword === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
});

const createMemberSchema = z.object({
  firstName: z.string().min(1, 'First name is required'),
  lastName: z.string().min(1, 'Last name is required'),
  email: z.string().email('Invalid email address'),
  role: z.enum(['ADMIN', 'MANAGER', 'MEMBER']).optional(),
  password: z.string().min(6, 'Password must be at least 6 characters').optional()
});

const updateMemberSchema = z.object({
  firstName: z.string().min(1, 'First name is required').optional(),
  lastName: z.string().min(1, 'Last name is required').optional(),
  email: z.string().email('Invalid email address').optional(),
  role: z.enum(['ADMIN', 'MANAGER', 'MEMBER']).optional(),
  avatar: z.string().optional()
});

// Get all users (Admin only)
router.get('/', authenticateToken, requireRole(['ADMIN']), async (req, res, next) => {
  try {
    const { search } = req.query;

    const where: any = {};
    if (search) {
      where.OR = [
        { firstName: { contains: search as string, mode: 'insensitive' } },
        { lastName: { contains: search as string, mode: 'insensitive' } },
        { email: { contains: search as string, mode: 'insensitive' } }
      ];
    }

    const users = await prisma.user.findMany({
      where,
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        avatar: true,
        role: true
      },
      orderBy: [
        { firstName: 'asc' },
        { lastName: 'asc' }
      ]
    });

    res.json({
      success: true,
      data: { users }
    });
  } catch (error) {
    next(error);
  }
});

// Get current user profile
router.get('/me', authenticateToken, async (req, res, next) => {
  try {
    const userId = (req as any).user.id;

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        avatar: true,
        role: true,
        createdAt: true,
        updatedAt: true
      }
    });

    if (!user) {
      throw createError('User not found', 404);
    }

    res.json({
      success: true,
      data: { user }
    });
  } catch (error) {
    next(error);
  }
});

// Update current user profile
router.put('/me', authenticateToken, async (req, res, next) => {
  try {
    const userId = (req as any).user.id;
    const updateData = updateProfileSchema.parse(req.body);

    const user = await prisma.user.update({
      where: { id: userId },
      data: updateData,
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        avatar: true,
        role: true,
        createdAt: true,
        updatedAt: true
      }
    });

    // Invalidate analytics cache
    await invalidateUserCache(userId);
    await invalidateAllAnalytics();

    res.json({
      success: true,
      message: 'Profile updated successfully',
      data: { user }
    });
  } catch (error) {
    next(error);
  }
});



// Change current user password
router.put('/me/password', authenticateToken, async (req, res, next) => {
  try {
    const userId = (req as any).user.id;
    const { currentPassword, newPassword } = changePasswordSchema.parse(req.body);

    const user = await prisma.user.findUnique({
      where: { id: userId }
    });

    if (!user) {
      throw createError('User not found', 404);
    }

    const isPasswordValid = await bcrypt.compare(currentPassword, user.password);
    if (!isPasswordValid) {
      throw createError('Current password is incorrect', 401);
    }

    const hashedPassword = await bcrypt.hash(newPassword, 12);
    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: { password: hashedPassword },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        avatar: true,
        role: true,
        createdAt: true,
        updatedAt: true
      }
    });

    // Invalidate analytics cache
    await invalidateUserCache(userId);
    await invalidateAllAnalytics();

    res.json({
      success: true,
      message: 'Password updated successfully',
      data: { user: updatedUser }
    });
  } catch (error) {
    next(error);
  }
});

// Get user statistics
router.get('/me/stats', authenticateToken, async (req, res, next) => {
  try {
    const userId = (req as any).user.id;

    // Get user's projects
    const projects = await prisma.project.findMany({
      where: {
        members: {
          some: {
            userId: userId
          }
        }
      },
      select: {
        id: true,
        name: true,
        status: true
      }
    });

    // Get user's tasks
    const tasks = await prisma.task.findMany({
      where: {
        OR: [
          { assigneeId: userId },
          { createdById: userId }
        ]
      },
      select: {
        id: true,
        title: true,
        status: true,
        priority: true,
        project: {
          select: {
            id: true,
            name: true
          }
        }
      }
    });

    // Get user's time entries
    const timeEntries = await prisma.timeEntry.findMany({
      where: { userId },
      select: {
        hours: true,
        date: true
      }
    });

    // Calculate statistics
    const totalProjects = projects.length;
    const activeProjects = projects.filter((p: any) => p.status === 'ACTIVE').length;
    const totalTasks = tasks.length;
    const completedTasks = tasks.filter((t: any) => t.status === 'COMPLETED').length;
    const totalHours = timeEntries.reduce((sum: number, entry: any) => sum + entry.hours, 0);

    // Calculate hours by month (last 6 months)
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

    const recentTimeEntries = timeEntries.filter((entry: any) => entry.date >= sixMonthsAgo);
    const hoursByMonth = recentTimeEntries.reduce((acc: Record<string, number>, entry: any) => {
      const month = entry.date.toISOString().slice(0, 7); // YYYY-MM format
      acc[month] = (acc[month] || 0) + entry.hours;
      return acc;
    }, {} as Record<string, number>);

    res.json({
      success: true,
      data: {
        stats: {
          totalProjects,
          activeProjects,
          totalTasks,
          completedTasks,
          totalHours,
          hoursByMonth
        }
      }
    });
  } catch (error) {
    next(error);
  }
});

// Get user's projects
router.get('/me/projects', authenticateToken, async (req, res, next) => {
  try {
    const userId = (req as any).user.id;
    const { status } = req.query;

    const where: any = {
      members: {
        some: {
          userId: userId
        }
      }
    };

    if (status) {
      where.status = status;
    }

    const projects = await prisma.project.findMany({
      where,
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
      orderBy: { updatedAt: 'desc' }
    });

    res.json({
      success: true,
      data: { projects }
    });
  } catch (error) {
    next(error);
  }
});

// Get user's tasks
router.get('/me/tasks', authenticateToken, async (req, res, next) => {
  try {
    const userId = (req as any).user.id;
    const { status, priority, projectId } = req.query;

    const where: any = {
      OR: [
        { assigneeId: userId },
        { createdById: userId }
      ]
    };

    if (status) {
      where.status = status;
    }

    if (priority) {
      where.priority = priority;
    }

    if (projectId) {
      where.projectId = projectId;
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
            timeEntries: true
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

// Get all members (Admin only)
router.get('/members', authenticateToken, requireRole(['ADMIN']), async (req, res, next) => {
  try {
    const { search, role } = req.query;

    const where: any = {};
    if (search) {
      where.OR = [
        { firstName: { contains: search as string, mode: 'insensitive' } },
        { lastName: { contains: search as string, mode: 'insensitive' } },
        { email: { contains: search as string, mode: 'insensitive' } }
      ];
    }

    if (role) {
      where.role = role;
    }

    const users = await prisma.user.findMany({
      where,
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        avatar: true,
        createdAt: true,
        updatedAt: true
      },
      orderBy: [
        { firstName: 'asc' },
        { lastName: 'asc' }
      ]
    });

    res.json({
      success: true,
      data: { users }
    });
  } catch (error) {
    next(error);
  }
});

// Create new member (Admin only)
router.post('/members', authenticateToken, requireRole(['ADMIN']), async (req, res, next) => {
  try {
    const memberData = createMemberSchema.parse(req.body);
    
    // Check if email already exists
    const existingUser = await prisma.user.findUnique({
      where: { email: memberData.email }
    });

    if (existingUser) {
      throw createError('User with this email already exists', 409);
    }

    // Hash password if provided, otherwise generate a random one
    const password = memberData.password || Math.random().toString(36).slice(-8);
    const hashedPassword = await bcrypt.hash(password, 12);

    const user = await prisma.user.create({
      data: {
        email: memberData.email,
        password: hashedPassword,
        firstName: memberData.firstName,
        lastName: memberData.lastName,
        role: memberData.role || 'MEMBER'
      },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        avatar: true,
        createdAt: true
      }
    });

    res.status(201).json({
      success: true,
      message: 'Member created successfully',
      data: { user, tempPassword: password }
    });
  } catch (error) {
    next(error);
  }
});

// Update member (Admin only)
router.put('/members/:id', authenticateToken, requireRole(['ADMIN']), async (req, res, next) => {
  try {
    const userId = req.params.id;
    const updateData = updateMemberSchema.parse(req.body);

    // Check if user exists
    const existingUser = await prisma.user.findUnique({
      where: { id: userId }
    });

    if (!existingUser) {
      throw createError('User not found', 404);
    }

    // Check if email is being changed and if it already exists
    if (updateData.email && updateData.email !== existingUser.email) {
      const emailExists = await prisma.user.findUnique({
        where: { email: updateData.email }
      });

      if (emailExists) {
        throw createError('Email already in use', 409);
      }
    }

    const user = await prisma.user.update({
      where: { id: userId },
      data: updateData,
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        avatar: true,
        updatedAt: true
      }
    });

    res.json({
      success: true,
      message: 'Member updated successfully',
      data: { user }
    });
  } catch (error) {
    next(error);
  }
});

// Delete member (Admin only)
router.delete('/members/:id', authenticateToken, requireRole(['ADMIN']), async (req, res, next) => {
  try {
    const userId = req.params.id;
    const currentUserId = (req as any).user.id;

    // Prevent admin from deleting themselves
    if (userId === currentUserId) {
      throw createError('Cannot delete your own account', 400);
    }

    // Check if user exists
    const user = await prisma.user.findUnique({
      where: { id: userId }
    });

    if (!user) {
      throw createError('User not found', 404);
    }

    // Check if user is the last admin
    if (user.role === 'ADMIN') {
      const adminCount = await prisma.user.count({
        where: { role: 'ADMIN' }
      });

      if (adminCount <= 1) {
        throw createError('Cannot delete the last admin user', 400);
      }
    }

    // Delete user and all related data
    await prisma.user.delete({
      where: { id: userId }
    });

    res.json({
      success: true,
      message: 'Member deleted successfully'
    });
  } catch (error) {
    next(error);
  }
});

// Get member by ID (Admin only)
router.get('/members/:id', authenticateToken, requireRole(['ADMIN']), async (req, res, next) => {
  try {
    const userId = req.params.id;

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        avatar: true,
        createdAt: true,
        updatedAt: true,
        _count: {
          select: {
            projectMemberships: true,
            createdTasks: true,
            assignedTasks: true,
            timeEntries: true
          }
        }
      }
    });

    if (!user) {
      throw createError('User not found', 404);
    }

    res.json({
      success: true,
      data: { user }
    });
  } catch (error) {
    next(error);
  }
});

export default router; 