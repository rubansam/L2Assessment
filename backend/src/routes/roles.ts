import express from 'express';
import { z } from 'zod';
import { PrismaClient } from '@prisma/client';
import { authenticateToken, requireRole } from '../middleware/auth';
import { createError } from '../middleware/errorHandler';

const router = express.Router();
const prisma = new PrismaClient();

// Role schema for validation
const createRoleSchema = z.object({
  name: z.string().min(1, 'Role name is required').max(50, 'Role name too long'),
  description: z.string().min(1, 'Description is required').max(200, 'Description too long'),
  permissions: z.array(z.string()).min(1, 'At least one permission is required'),
  color: z.string().optional().default('bg-gray-100 text-gray-800')
});

const updateRoleSchema = createRoleSchema.partial();

// Get all custom roles (Admin only)
router.get('/', authenticateToken, requireRole(['ADMIN']), async (req, res, next) => {
  try {
    const roles = await prisma.customRole.findMany({
      orderBy: { createdAt: 'desc' }
    });

    res.json({
      success: true,
      data: { roles }
    });
  } catch (error) {
    next(error);
  }
});

// Get a specific custom role (Admin only)
router.get('/:id', authenticateToken, requireRole(['ADMIN']), async (req, res, next) => {
  try {
    const { id } = req.params;
    
    const role = await prisma.customRole.findUnique({
      where: { id }
    });

    if (!role) {
      throw createError('Role not found', 404);
    }

    res.json({
      success: true,
      data: { role }
    });
  } catch (error) {
    next(error);
  }
});

// Create a new custom role (Admin only)
router.post('/', authenticateToken, requireRole(['ADMIN']), async (req, res, next) => {
  try {
    const roleData = createRoleSchema.parse(req.body);
    
    // Check if role name already exists
    const existingRole = await prisma.customRole.findFirst({
      where: { name: roleData.name }
    });

    if (existingRole) {
      throw createError('Role with this name already exists', 400);
    }

    const role = await prisma.customRole.create({
      data: roleData
    });

    res.status(201).json({
      success: true,
      data: { role }
    });
  } catch (error) {
    next(error);
  }
});

// Update a custom role (Admin only)
router.put('/:id', authenticateToken, requireRole(['ADMIN']), async (req, res, next) => {
  try {
    const { id } = req.params;
    const updateData = updateRoleSchema.parse(req.body);
    
    // Check if role exists
    const existingRole = await prisma.customRole.findUnique({
      where: { id }
    });

    if (!existingRole) {
      throw createError('Role not found', 404);
    }

    // If name is being updated, check for duplicates
    if (updateData.name && updateData.name !== existingRole.name) {
      const duplicateRole = await prisma.customRole.findFirst({
        where: { 
          name: updateData.name,
          id: { not: id }
        }
      });

      if (duplicateRole) {
        throw createError('Role with this name already exists', 400);
      }
    }

    const role = await prisma.customRole.update({
      where: { id },
      data: updateData
    });

    res.json({
      success: true,
      data: { role }
    });
  } catch (error) {
    next(error);
  }
});

// Delete a custom role (Admin only)
router.delete('/:id', authenticateToken, requireRole(['ADMIN']), async (req, res, next) => {
  try {
    const { id } = req.params;
    
    // Check if role exists
    const existingRole = await prisma.customRole.findUnique({
      where: { id }
    });

    if (!existingRole) {
      throw createError('Role not found', 404);
    }

    // Check if role is being used by any users
    const usersWithRole = await prisma.user.findMany({
      where: { customRoleId: id }
    });

    if (usersWithRole.length > 0) {
      throw createError('Cannot delete role that is assigned to users', 400);
    }

    await prisma.customRole.delete({
      where: { id }
    });

    res.json({
      success: true,
      message: 'Role deleted successfully'
    });
  } catch (error) {
    next(error);
  }
});

export default router; 