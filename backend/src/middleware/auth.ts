import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

interface AuthRequest extends Request {
  user?: {
    id: string;
    email: string;
    role: string;
  };
  projectRole?: string;
}

export const authenticateToken = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<Response | void> => {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

    if (!token) {
      return res.status(401).json({ message: 'Access token required' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET!) as any;
    
    // Verify user still exists in database
    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      select: { id: true, email: true, role: true }
    });

    if (!user) {
      return res.status(401).json({ message: 'User not found' });
    }

    req.user = user;
    next();
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) {
      return res.status(403).json({ message: 'Invalid token' });
    }
    if (error instanceof jwt.TokenExpiredError) {
      return res.status(401).json({ message: 'Token expired' });
    }
    return res.status(500).json({ message: 'Authentication error' });
  }
};

export const requireRole = (roles: string[]) => {
  return (req: AuthRequest, res: Response, next: NextFunction): Response | void => {
    if (!req.user) {
      return res.status(401).json({ message: 'Authentication required' });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ message: 'Insufficient permissions' });
    }

    next();
  };
};

export const requireProjectAccess = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<Response | void> => {
  try {
    console.log('requireProjectAccess - params:', req.params);
    console.log('requireProjectAccess - body:', req.body);
    console.log('requireProjectAccess - user:', req.user);
    
    const projectId = req.params.id || req.params.projectId || req.body.projectId;
    
    console.log('requireProjectAccess - projectId:', projectId);
    
    if (!projectId) {
      return res.status(400).json({ message: 'Project ID required' });
    }

    // Admin users have access to all projects
    if (req.user!.role === 'ADMIN') {
      req.projectRole = 'ADMIN';
      return next();
    }

    const projectMember = await prisma.projectMember.findUnique({
      where: {
        userId_projectId: {
          userId: req.user!.id,
          projectId: projectId
        }
      }
    });

    if (!projectMember) {
      return res.status(403).json({ message: 'Access denied to project' });
    }

    req.projectRole = projectMember.role;
    next();
  } catch (error) {
    return res.status(500).json({ message: 'Error checking project access' });
  }
};

export const requireProjectEditAccess = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<Response | void> => {
  try {
    const projectId = req.params.id || req.params.projectId || req.body.projectId;
    
    console.log('requireProjectEditAccess - projectId:', projectId);
    console.log('requireProjectEditAccess - params:', req.params);
    console.log('requireProjectEditAccess - body:', req.body);
    
    if (!projectId) {
      return res.status(400).json({ message: 'Project ID required' });
    }

    // Check if user is ADMIN or MANAGER (can edit any project)
    if (req.user && ['ADMIN', 'MANAGER'].includes(req.user.role)) {
      // Get project member info for context
      const projectMember = await prisma.projectMember.findUnique({
        where: {
          userId_projectId: {
            userId: req.user.id,
            projectId: projectId
          }
        }
      });
      req.projectRole = projectMember?.role || 'ADMIN';
      return next();
    }

    // For other users, check project-specific permissions
    const projectMember = await prisma.projectMember.findUnique({
      where: {
        userId_projectId: {
          userId: req.user!.id,
          projectId: projectId
        }
      }
    });

    if (!projectMember) {
      return res.status(403).json({ message: 'Access denied to project' });
    }

    // Only OWNER and MANAGER roles can edit projects
    if (!['OWNER', 'MANAGER'].includes(projectMember.role)) {
      return res.status(403).json({ message: 'Insufficient permissions to edit project' });
    }

    req.projectRole = projectMember.role;
    next();
  } catch (error) {
    return res.status(500).json({ message: 'Error checking project edit access' });
  }
}; 