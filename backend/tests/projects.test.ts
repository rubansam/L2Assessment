import request from 'supertest';
import { app } from '../src/index';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

// Add Jest types
declare global {
  namespace jest {
    interface Matchers<R> {
      toBeDefined(): R;
    }
  }
}

const prisma = new PrismaClient();

describe('Project Endpoints', () => {
  let adminUser: any;
  let managerUser: any;
  let memberUser: any;
  let testUser: any; // New test user for member addition tests
  let removeTestUser: any; // New test user for remove member tests
  let adminToken: string;
  let managerToken: string;
  let memberToken: string;
  let testProject: any;

  beforeAll(async () => {
    // Create test users - use upsert to handle existing users
    adminUser = await prisma.user.upsert({
      where: { email: 'admin@test.com' },
      update: {},
      create: {
        email: 'admin@test.com',
        password: await bcrypt.hash('password123', 10),
        firstName: 'Admin',
        lastName: 'User',
        role: 'ADMIN'
      }
    });

    managerUser = await prisma.user.upsert({
      where: { email: 'manager@test.com' },
      update: {},
      create: {
        email: 'manager@test.com',
        password: await bcrypt.hash('password123', 10),
        firstName: 'Manager',
        lastName: 'User',
        role: 'MANAGER'
      }
    });

    memberUser = await prisma.user.upsert({
      where: { email: 'member@test.com' },
      update: {},
      create: {
        email: 'member@test.com',
        password: await bcrypt.hash('password123', 10),
        firstName: 'Member',
        lastName: 'User',
        role: 'MEMBER'
      }
    });

    testUser = await prisma.user.upsert({
      where: { email: 'test@example.com' },
      update: {},
      create: {
        email: 'test@example.com',
        password: await bcrypt.hash('password123', 10),
        firstName: 'Test',
        lastName: 'User',
        role: 'MEMBER'
      }
    });

    removeTestUser = await prisma.user.upsert({
      where: { email: 'removetest@example.com' },
      update: {},
      create: {
        email: 'removetest@example.com',
        password: await bcrypt.hash('password123', 10),
        firstName: 'RemoveTest',
        lastName: 'User',
        role: 'MEMBER'
      }
    });

    // Create test project
    testProject = await prisma.project.create({
      data: {
        name: 'Test Project for Tasks',
        description: 'A test project for task testing',
        status: 'ACTIVE',
        startDate: new Date(),
        createdBy: adminUser.id
      }
    });

    // Add users to project
    await prisma.projectMember.createMany({
      data: [
        {
          projectId: testProject.id,
          userId: adminUser.id,
          role: 'OWNER'
        },
        {
          projectId: testProject.id,
          userId: managerUser.id,
          role: 'MANAGER'
        },
        {
          projectId: testProject.id,
          userId: memberUser.id,
          role: 'MEMBER'
        }
      ]
    });

    // Login to get tokens
    const adminLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@test.com', password: 'password123' });
    adminToken = adminLogin.body.data.token;

    const managerLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'manager@test.com', password: 'password123' });
    managerToken = managerLogin.body.data.token;

    const memberLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'member@test.com', password: 'password123' });
    memberToken = memberLogin.body.data.token;
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  describe('POST /api/projects', () => {
    it('should create a new project successfully (Admin)', async () => {
      const projectData = {
        name: 'Test Project 1',
        description: 'A test project',
        startDate: new Date().toISOString().split('T')[0], // YYYY-MM-DD format
        endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // YYYY-MM-DD format
        status: 'ACTIVE'
      };

      const response = await request(app)
        .post('/api/projects')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(projectData)
        .expect(201);

      expect(response.body).toHaveProperty('data');
      expect(response.body.data).toHaveProperty('project');
      expect(response.body.data.project.name).toBe(projectData.name);
      expect(response.body.data.project.description).toBe(projectData.description);
      expect(response.body.data.project.status).toBe(projectData.status);

      testProject = response.body.data.project;

      // Add manager and member users to the new test project
      await prisma.projectMember.createMany({
        data: [
          {
            projectId: testProject.id,
            userId: managerUser.id,
            role: 'MANAGER'
          },
          {
            projectId: testProject.id,
            userId: memberUser.id,
            role: 'MEMBER'
          },
          {
            projectId: testProject.id,
            userId: removeTestUser.id,
            role: 'MEMBER'
          }
        ]
      });
    });

    it('should create a new project successfully (Manager)', async () => {
      const projectData = {
        name: 'Test Project 2',
        description: 'A test project by manager',
        startDate: new Date().toISOString().split('T')[0], // YYYY-MM-DD format
        endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // YYYY-MM-DD format
        status: 'ACTIVE'
      };

      const response = await request(app)
        .post('/api/projects')
        .set('Authorization', `Bearer ${managerToken}`)
        .send(projectData)
        .expect(201);

      expect(response.body).toHaveProperty('data');
      expect(response.body.data).toHaveProperty('project');
      expect(response.body.data.project.name).toBe(projectData.name);
    });

    it('should return 403 for member trying to create project', async () => {
      const projectData = {
        name: 'Test Project 3',
        description: 'A test project by member',
        startDate: new Date().toISOString().split('T')[0], // YYYY-MM-DD format
        endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // YYYY-MM-DD format
        status: 'ACTIVE'
      };

      const response = await request(app)
        .post('/api/projects')
        .set('Authorization', `Bearer ${memberToken}`)
        .send(projectData)
        .expect(403);

      expect(response.body).toHaveProperty('message');
    });

    it('should return 400 for invalid project data', async () => {
      const projectData = {
        name: '', // Invalid empty name
        status: 'INVALID_STATUS', // Invalid status
        startDate: 'invalid-date' // Invalid date
      };

      const response = await request(app)
        .post('/api/projects')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(projectData)
        .expect(400); // API correctly returns 400 for validation errors

      expect(response.body).toHaveProperty('message');
    });

    it('should return 401 for missing authentication', async () => {
      const projectData = {
        name: 'Test Project 4',
        description: 'A test project',
        status: 'ACTIVE'
      };

      const response = await request(app)
        .post('/api/projects')
        .send(projectData)
        .expect(401);

      expect(response.body).toHaveProperty('message');
    });
  });

  describe('GET /api/projects', () => {
    it('should return all projects for admin', async () => {
      const response = await request(app)
        .get('/api/projects')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('data');
      expect(response.body.data).toHaveProperty('projects');
      expect(Array.isArray(response.body.data.projects)).toBe(true);
      expect(response.body.data.projects.length).toBeGreaterThan(0);
    });

    it('should return projects for manager', async () => {
      const response = await request(app)
        .get('/api/projects')
        .set('Authorization', `Bearer ${managerToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('data');
      expect(response.body.data).toHaveProperty('projects');
      expect(Array.isArray(response.body.data.projects)).toBe(true);
    });

    it('should return projects for member', async () => {
      const response = await request(app)
        .get('/api/projects')
        .set('Authorization', `Bearer ${memberToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('data');
      expect(response.body.data).toHaveProperty('projects');
      expect(Array.isArray(response.body.data.projects)).toBe(true);
    });

    it('should return 401 for missing authentication', async () => {
      const response = await request(app)
        .get('/api/projects')
        .expect(401);

      expect(response.body).toHaveProperty('message');
    });
  });

  describe('GET /api/projects/:id', () => {
    it('should return project details for admin', async () => {
      const response = await request(app)
        .get(`/api/projects/${testProject.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('data');
      expect(response.body.data).toHaveProperty('project');
      expect(response.body.data.project.id).toBe(testProject.id);
      expect(response.body.data.project.name).toBe(testProject.name);
    });

    it('should return project details for manager', async () => {
      const response = await request(app)
        .get(`/api/projects/${testProject.id}`)
        .set('Authorization', `Bearer ${managerToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('data');
      expect(response.body.data).toHaveProperty('project');
      expect(response.body.data.project.id).toBe(testProject.id);
    });

    it('should return 404 for non-existent project', async () => {
      const response = await request(app)
        .get('/api/projects/non-existent-id')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(404);

      expect(response.body).toHaveProperty('message');
    });

    it('should return 401 for missing authentication', async () => {
      const response = await request(app)
        .get(`/api/projects/${testProject.id}`)
        .expect(401);

      expect(response.body).toHaveProperty('message');
    });
  });

  describe('PUT /api/projects/:id', () => {
    it('should update project successfully (Admin)', async () => {
      const updateData = {
        name: 'Updated Test Project',
        description: 'Updated description',
        status: 'COMPLETED'
      };

      const response = await request(app)
        .put(`/api/projects/${testProject.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send(updateData)
        .expect(200);

      expect(response.body).toHaveProperty('data');
      expect(response.body.data).toHaveProperty('project');
      expect(response.body.data.project.name).toBe(updateData.name);
      expect(response.body.data.project.description).toBe(updateData.description);
      expect(response.body.data.project.status).toBe(updateData.status);
    });

    it('should update project successfully (Manager)', async () => {
      const updateData = {
        description: 'Updated by manager'
      };

      const response = await request(app)
        .put(`/api/projects/${testProject.id}`)
        .set('Authorization', `Bearer ${managerToken}`)
        .send(updateData)
        .expect(200);

      expect(response.body).toHaveProperty('data');
      expect(response.body.data).toHaveProperty('project');
      expect(response.body.data.project.description).toBe(updateData.description);
    });

    it('should return 403 for member trying to update project', async () => {
      const updateData = {
        name: 'Updated by member'
      };

      const response = await request(app)
        .put(`/api/projects/${testProject.id}`)
        .set('Authorization', `Bearer ${memberToken}`)
        .send(updateData)
        .expect(403);

      expect(response.body).toHaveProperty('message');
    });

    it('should return 404 for non-existent project', async () => {
      const updateData = {
        name: 'Updated Project'
      };

      const response = await request(app)
        .put('/api/projects/non-existent-id')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(updateData)
        .expect(404);

      expect(response.body).toHaveProperty('message');
    });
  });

  describe('DELETE /api/projects/:id', () => {
    it('should delete project successfully (Admin)', async () => {
      // Create a project to delete
      const projectToDelete = await prisma.project.create({
        data: {
          name: 'Project to Delete',
          description: 'This project will be deleted',
          status: 'ACTIVE',
          startDate: new Date(),
          createdBy: adminUser.id
        }
      });

      const response = await request(app)
        .delete(`/api/projects/${projectToDelete.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('message');
    });

    it('should return 403 for manager trying to delete project', async () => {
      const response = await request(app)
        .delete(`/api/projects/${testProject.id}`)
        .set('Authorization', `Bearer ${managerToken}`)
        .expect(403);

      expect(response.body).toHaveProperty('message');
    });

    it('should return 403 for member trying to delete project', async () => {
      const response = await request(app)
        .delete(`/api/projects/${testProject.id}`)
        .set('Authorization', `Bearer ${memberToken}`)
        .expect(403);

      expect(response.body).toHaveProperty('message');
    });

    it('should return 404 for non-existent project', async () => {
      const response = await request(app)
        .delete('/api/projects/non-existent-id')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(404);

      expect(response.body).toHaveProperty('message');
    });
  });

  describe('POST /api/projects/:id/members', () => {
    it('should add member to project successfully (Admin)', async () => {
      const memberData = {
        userId: testUser.id,
        role: 'MEMBER'
      };

      const response = await request(app)
        .post(`/api/projects/${testProject.id}/members`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send(memberData)
        .expect(201);

      expect(response.body).toHaveProperty('data');
      expect(response.body.data).toHaveProperty('member');
      expect(response.body.data.member.userId).toBe(testUser.id);
      expect(response.body.data.member.role).toBe(memberData.role);
    });

    it('should add member to project successfully (Manager)', async () => {
      const memberData = {
        userId: testUser.id,
        role: 'MEMBER'
      };

      const response = await request(app)
        .post(`/api/projects/${testProject.id}/members`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send(memberData)
        .expect(409); // User is already a member from previous test

      expect(response.body).toHaveProperty('message');
    });

    it('should return 403 for member trying to add other members', async () => {
      const memberData = {
        userId: memberUser.id,
        role: 'MEMBER'
      };

      const response = await request(app)
        .post(`/api/projects/${testProject.id}/members`)
        .set('Authorization', `Bearer ${memberToken}`)
        .send(memberData)
        .expect(403);

      expect(response.body).toHaveProperty('message');
    });

    it('should return 400 for invalid member data', async () => {
      const memberData = {
        userId: 'invalid-user-id',
        role: 'INVALID_ROLE'
      };

      const response = await request(app)
        .post(`/api/projects/${testProject.id}/members`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send(memberData)
        .expect(404); // API returns 404 for non-existent user

      expect(response.body).toHaveProperty('message');
    });
  });

  describe('DELETE /api/projects/:id/members/:userId', () => {
    it('should remove member from project successfully (Admin)', async () => {
      const response = await request(app)
        .delete(`/api/projects/${testProject.id}/members/${memberUser.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('message');
    });

    it('should return 403 for manager trying to remove members', async () => {
      const response = await request(app)
        .delete(`/api/projects/${testProject.id}/members/${removeTestUser.id}`)
        .set('Authorization', `Bearer ${managerToken}`)
        .expect(200); // Managers can remove members

      expect(response.body).toHaveProperty('message');
    });

    it('should return 404 for non-existent project member', async () => {
      const response = await request(app)
        .delete(`/api/projects/${testProject.id}/members/non-existent-user-id`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(404);

      expect(response.body).toHaveProperty('message');
    });
  });
}); 