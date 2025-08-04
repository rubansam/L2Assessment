import { Router } from 'express';
import { z } from 'zod';
import { PrismaClient } from '@prisma/client';
import { createError } from '../middleware/errorHandler';
import { authenticateToken, requireProjectAccess, requireProjectEditAccess, requireRole } from '../middleware/auth';
import { invalidateProjectCache, invalidateAllAnalytics, invalidateUserCache } from '../services/analyticsService';
import logger  from '../utils/logger';

const router = Router();
const prisma = new PrismaClient();

// Validation schemas
const createProjectSchema = z.object({
  name: z.string().min(1, 'Project name is required'),
  description: z.string().optional(),
  startDate: z.string().min(1, 'Start date is required'),
  endDate: z.string().min(1, 'End date is required').optional(),
  members: z.array(z.object({
    userId: z.string(),
    role: z.enum(['OWNER', 'MANAGER', 'MEMBER', 'VIEWER'])
  })).optional(),
  milestones: z.array(z.object({
    title: z.string().min(1, 'Milestone title is required'),
    description: z.string().optional(),
    dueDate: z.string().min(1, 'Due date is required')
  })).optional()
});

const updateProjectSchema = z.object({
  name: z.string().min(1, 'Project name is required').optional(),
  description: z.string().optional(),
  status: z.enum(['ACTIVE', 'COMPLETED', 'ON_HOLD', 'CANCELLED']).optional(),
  startDate: z.string().min(1, 'Start date is required').optional(),
  endDate: z.string().min(1, 'End date is required').optional()
});

// Get all projects
router.get('/', authenticateToken, async (req, res, next) => {
  try {
    const userId = (req as any).user.id;
    const userRole = (req as any).user.role;
    const { status, search } = req.query;

    let where: any = {};

    // Filter by status if provided
    if (status) {
      where.status = status;
    }

    // Filter by search if provided
    if (search) {
      where.OR = [
        { name: { contains: search as string, mode: 'insensitive' } },
        { description: { contains: search as string, mode: 'insensitive' } }
      ];
    }

    // Role-based filtering
    if (userRole !== 'ADMIN') {
      // Non-admin users can only see projects they're members of
      where.members = {
        some: {
          userId: userId
        }
      };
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
      orderBy: { createdAt: 'desc' }
    });

    res.json({
      success: true,
      data: { projects }
    });
  } catch (error) {
    next(error);
  }
});

// Create new project
router.post('/', authenticateToken, requireRole(['ADMIN', 'MANAGER']), async (req, res, next) => {
  try {
    logger.info('Creating new project');
    
    const userId = (req as any).user.id;
    const { name, description, startDate, endDate, members, milestones } = createProjectSchema.parse(req.body);

    const project = await prisma.project.create({
      data: {
        name,
        description,
        startDate: new Date(startDate + 'T00:00:00.000Z'),
        endDate: endDate ? new Date(endDate + 'T00:00:00.000Z') : null,
        createdBy: userId,
        members: {
          create: [
            // Add creator as owner
            {
              userId: userId,
              role: 'OWNER'
            },
            // Add other members if provided
            ...(members && members.length > 0 ? members.map((member: any) => ({
              userId: member.userId,
              role: member.role
            })) : [])
          ]
        },
        milestones: {
          create: (milestones || []).map((milestone: any) => ({
            title: milestone.title,
            description: milestone.description,
            dueDate: new Date(milestone.dueDate + 'T00:00:00.000Z')
          }))
        }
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
        milestones: {
          orderBy: { dueDate: 'asc' }
        },
        _count: {
          select: {
            tasks: true,
            milestones: true
          }
        }
      }
    });

    logger.info(`Project created: ${project.name} by user ${userId}`);

    // Emit socket event for real-time updates
    const io = req.app.get('io');
    project.members.forEach((member: any) => {
      io.to(`user-${member.userId}`).emit('project-created', { project });
    });

    // Invalidate analytics cache
    await invalidateAllAnalytics();

    res.status(201).json({
      success: true,
      message: 'Project created successfully',
      data: { project }
    });
  } catch (error) {
    next(error);
  }
});

// Get project by ID
router.get('/:id',authenticateToken, requireProjectAccess, async (req: any, res, next) => {
  try {
    logger.debug('GET /projects/:id - Request params:', req.params);
    logger.debug('GET /projects/:id - User:', req.user);
    
    const projectId = req.params.id;

    const project = await prisma.project.findUnique({
      where: { id: projectId },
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
        tasks: {
          include: {
            assignee: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true
              }
            }
          },
          orderBy: { createdAt: 'desc' }
        },
        milestones: {
          orderBy: { dueDate: 'asc' }
        },
        _count: {
          select: {
            tasks: true,
            milestones: true
          }
        }
      }
    });

    if (!project) {
      throw createError('Project not found', 404);
    }

    res.json({
      success: true,
      data: { project }
    });
  } catch (error) {
    next(error);
  }
});

// Update project
router.put('/:id', authenticateToken,requireProjectEditAccess, async (req, res, next) => {
  try {
    const projectId = req.params.id;
    const updateData = updateProjectSchema.parse(req.body);

    // Convert date strings to Date objects
    if (updateData.startDate) {
      (updateData as any).startDate = new Date(updateData.startDate as string + 'T00:00:00.000Z');
    }
    if (updateData.endDate) {
      (updateData as any).endDate = new Date(updateData.endDate as string + 'T00:00:00.000Z');
    }

    const project = await prisma.project.update({
      where: { id: projectId },
      data: updateData,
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
        }
      }
    });

    // Emit socket event for real-time updates
    const io = req.app.get('io');
    io.to(`project-${projectId}`).emit('project-updated', { project });

    // Invalidate analytics cache
    await invalidateProjectCache(projectId);
    await invalidateAllAnalytics();

    res.json({
      success: true,
      message: 'Project updated successfully',
      data: { project }
    });
  } catch (error) {
    next(error);
  }
});

// Delete project
router.delete('/:id', authenticateToken, requireProjectAccess, async (req, res, next) => {
  try {
    const projectId = req.params.id;
    const projectRole = (req as any).projectRole;
    const userRole = (req as any).user.role;

    // Only owners and admins can delete projects
    if (userRole !== 'ADMIN' && projectRole !== 'OWNER') {
      throw createError('Only project owners and admins can delete projects', 403);
    }

    await prisma.project.delete({
      where: { id: projectId }
    });

    // Emit socket event for real-time updates
    const io = req.app.get('io');
    io.to(`project-${projectId}`).emit('project-deleted', { projectId });

    // Invalidate analytics cache
    await invalidateProjectCache(projectId);
    await invalidateAllAnalytics();

    res.json({
      success: true,
      message: 'Project deleted successfully'
    });
  } catch (error) {
    next(error);
  }
});

// Add member to project
router.post('/:id/members',authenticateToken, requireProjectEditAccess, async (req, res, next) => {
  try {
    const projectId = req.params.id;
    const { userId, role } = req.body;
    const userRole = (req as any).user.role;
    const projectRole = (req as any).projectRole;

    if (!userId || !role) {
      throw createError('User ID and role are required', 400);
    }

    // Check if user exists
    const user = await prisma.user.findUnique({
      where: { id: userId }
    });

    if (!user) {
      throw createError('User not found', 404);
    }

    // Check if user is already a member
    const existingMember = await prisma.projectMember.findUnique({
      where: {
        userId_projectId: {
          userId,
          projectId
        }
      }
    });

    if (existingMember) {
      throw createError('User is already a member of this project', 409);
    }

    const member = await prisma.projectMember.create({
      data: {
        userId,
        projectId,
        role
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

    // Emit socket event for real-time updates
    const io = req.app.get('io');
    io.to(`project-${projectId}`).emit('member-added', { member });

    // Invalidate analytics cache
    await invalidateProjectCache(projectId);
    await invalidateUserCache(userId);
    await invalidateAllAnalytics();

    res.status(201).json({
      success: true,
      message: 'Member added successfully',
      data: { member }
    });
  } catch (error) {
    next(error);
  }
});

// Remove member from project
router.delete('/:id/members/:userId',authenticateToken, requireProjectEditAccess, async (req, res, next) => {
  try {
    const { id: projectId, userId } = req.params;
    const projectRole = (req as any).projectRole;
    const userRole = (req as any).user.role;

    // Only owners, managers, and admins can remove members
    if (userRole !== 'ADMIN' && !['OWNER', 'MANAGER'].includes(projectRole)) {
      throw createError('Insufficient permissions to remove members', 403);
    }

    // Check if trying to remove the last owner
    if (projectRole === 'MANAGER' && userRole !== 'ADMIN') {
      const memberToRemove = await prisma.projectMember.findUnique({
        where: {
          userId_projectId: {
            userId,
            projectId
          }
        }
      });

      if (memberToRemove?.role === 'OWNER') {
        throw createError('Managers cannot remove project owners', 403);
      }
    }

    await prisma.projectMember.delete({
      where: {
        userId_projectId: {
          userId,
          projectId
        }
      }
    });

    // Emit socket event for real-time updates
    const io = req.app.get('io');
    io.to(`project-${projectId}`).emit('member-removed', { userId, projectId });

    // Invalidate analytics cache
    await invalidateProjectCache(projectId);
    await invalidateUserCache(userId);
    await invalidateAllAnalytics();

    res.json({
      success: true,
      message: 'Member removed successfully'
    });
  } catch (error) {
    next(error);
  }
});

export default router; 