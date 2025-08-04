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

describe('Task Endpoints', () => {
  let adminUser: any;
  let managerUser: any;
  let memberUser: any;
  let adminToken: string;
  let managerToken: string;
  let memberToken: string;
  let testProject: any;
  let testTask: any;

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

    // Add users to project - use individual creates to avoid conflicts
    await prisma.projectMember.upsert({
      where: {
        userId_projectId: {
          userId: adminUser.id,
          projectId: testProject.id
        }
      },
      update: { role: 'OWNER' },
      create: {
        projectId: testProject.id,
        userId: adminUser.id,
        role: 'OWNER'
      }
    });

    await prisma.projectMember.upsert({
      where: {
        userId_projectId: {
          userId: managerUser.id,
          projectId: testProject.id
        }
      },
      update: { role: 'MANAGER' },
      create: {
        projectId: testProject.id,
        userId: managerUser.id,
        role: 'MANAGER'
      }
    });

    await prisma.projectMember.upsert({
      where: {
        userId_projectId: {
          userId: memberUser.id,
          projectId: testProject.id
        }
      },
      update: { role: 'MEMBER' },
      create: {
        projectId: testProject.id,
        userId: memberUser.id,
        role: 'MEMBER'
      }
    });

    // Create test task
    testTask = await prisma.task.create({
      data: {
        title: 'Test Task',
        description: 'A test task for testing',
        status: 'TODO',
        priority: 'MEDIUM',
        estimatedHours: 8,
        projectId: testProject.id,
        createdById: adminUser.id,
        billable: true
      }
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

  describe('GET /api/tasks', () => {
    it('should return all tasks for admin', async () => {
      const response = await request(app)
        .get('/api/tasks')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('data');
      expect(response.body.data).toHaveProperty('tasks');
      expect(Array.isArray(response.body.data.tasks)).toBe(true);
      expect(response.body.data.tasks.length).toBeGreaterThan(0);
    });

    it('should filter tasks by project', async () => {
      const response = await request(app)
        .get(`/api/tasks?projectId=${testProject.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('data');
      expect(response.body.data).toHaveProperty('tasks');
      expect(Array.isArray(response.body.data.tasks)).toBe(true);
      response.body.data.tasks.forEach((task: any) => {
        expect(task.projectId).toBe(testProject.id);
      });
    });

    it('should filter tasks by status', async () => {
      const response = await request(app)
        .get('/api/tasks?status=TODO')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('data');
      expect(response.body.data).toHaveProperty('tasks');
      expect(Array.isArray(response.body.data.tasks)).toBe(true);
      response.body.data.tasks.forEach((task: any) => {
        expect(task.status).toBe('TODO');
      });
    });

    it('should filter tasks by billable status', async () => {
      const response = await request(app)
        .get('/api/tasks?billable=true')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('data');
      expect(response.body.data).toHaveProperty('tasks');
      expect(Array.isArray(response.body.data.tasks)).toBe(true);
      response.body.data.tasks.forEach((task: any) => {
        expect(task.billable).toBe(true);
      });
    });

    it('should return 401 for missing authentication', async () => {
      const response = await request(app)
        .get('/api/tasks')
        .expect(401);

      expect(response.body).toHaveProperty('message');
    });
  });

  describe('GET /api/tasks/:id', () => {
    it('should return task details for admin', async () => {
      const response = await request(app)
        .get(`/api/tasks/${testTask.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('data');
      expect(response.body.data).toHaveProperty('task');
      expect(response.body.data.task.id).toBe(testTask.id);
      expect(response.body.data.task.title).toBe(testTask.title);
    });

    it('should return task details for manager', async () => {
      const response = await request(app)
        .get(`/api/tasks/${testTask.id}`)
        .set('Authorization', `Bearer ${managerToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('data');
      expect(response.body.data).toHaveProperty('task');
      expect(response.body.data.task.id).toBe(testTask.id);
    });

    it('should return 404 for non-existent task', async () => {
      const response = await request(app)
        .get('/api/tasks/non-existent-id')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(404);

      expect(response.body).toHaveProperty('message');
    });

    it('should return 401 for missing authentication', async () => {
      const response = await request(app)
        .get(`/api/tasks/${testTask.id}`)
        .expect(401);

      expect(response.body).toHaveProperty('message');
    });
  });

  describe('POST /api/tasks', () => {
    it('should create a new task successfully (Admin)', async () => {
      const taskData = {
        title: 'New Test Task',
        description: 'A new test task',
        status: 'TODO',
        priority: 'HIGH',
        estimatedHours: 16,
        projectId: testProject.id,
        assigneeId: memberUser.id,
        billable: true
      };

      const response = await request(app)
        .post('/api/tasks')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(taskData)
        .expect(201);

      expect(response.body).toHaveProperty('data');
      expect(response.body.data).toHaveProperty('task');
      expect(response.body.data.task.title).toBe(taskData.title);
      expect(response.body.data.task.description).toBe(taskData.description);
      expect(response.body.data.task.status).toBe(taskData.status);
      expect(response.body.data.task.priority).toBe(taskData.priority);
      expect(response.body.data.task.billable).toBe(taskData.billable);
    });

    it('should create a new task successfully (Manager)', async () => {
      const taskData = {
        title: 'Manager Test Task',
        description: 'A test task by manager',
        status: 'TODO',
        priority: 'MEDIUM',
        estimatedHours: 8,
        projectId: testProject.id,
        billable: false
      };

      const response = await request(app)
        .post('/api/tasks')
        .set('Authorization', `Bearer ${managerToken}`)
        .send(taskData)
        .expect(201);

      expect(response.body).toHaveProperty('data');
      expect(response.body.data).toHaveProperty('task');
      expect(response.body.data.task.title).toBe(taskData.title);
      expect(response.body.data.task.billable).toBe(taskData.billable);
    });

    it('should return 403 for member trying to create task', async () => {
      const taskData = {
        title: 'Member Test Task',
        description: 'A test task by member',
        status: 'TODO',
        priority: 'LOW',
        projectId: testProject.id
      };

      const response = await request(app)
        .post('/api/tasks')
        .set('Authorization', `Bearer ${memberToken}`)
        .send(taskData)
        .expect(403);

      expect(response.body).toHaveProperty('message');
    });

    it('should return 400 for invalid task data', async () => {
      const taskData = {
        title: '', // Invalid empty title
        status: 'INVALID_STATUS', // Invalid status
        projectId: testProject.id
      };

      const response = await request(app)
        .post('/api/tasks')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(taskData)
        .expect(400); // API correctly returns 400 for validation errors

      expect(response.body).toHaveProperty('message');
    });

    it('should return 401 for missing authentication', async () => {
      const taskData = {
        title: 'Unauthenticated Task',
        description: 'A task without auth',
        projectId: testProject.id
      };

      const response = await request(app)
        .post('/api/tasks')
        .send(taskData)
        .expect(401);

      expect(response.body).toHaveProperty('message');
    });
  });

  describe('PUT /api/tasks/:id', () => {
    it('should update task successfully (Admin)', async () => {
      const updateData = {
        title: 'Updated Test Task',
        description: 'Updated description',
        status: 'IN_PROGRESS',
        priority: 'HIGH',
        estimatedHours: 12,
        billable: false
      };

      const response = await request(app)
        .put(`/api/tasks/${testTask.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send(updateData)
        .expect(200);

      expect(response.body).toHaveProperty('data');
      expect(response.body.data).toHaveProperty('task');
      expect(response.body.data.task.title).toBe(updateData.title);
      expect(response.body.data.task.description).toBe(updateData.description);
      expect(response.body.data.task.status).toBe(updateData.status);
      expect(response.body.data.task.priority).toBe(updateData.priority);
      expect(response.body.data.task.billable).toBe(updateData.billable);
    });

    it('should update task successfully (Manager)', async () => {
      const updateData = {
        description: 'Updated by manager',
        status: 'COMPLETED'
      };

      const response = await request(app)
        .put(`/api/tasks/${testTask.id}`)
        .set('Authorization', `Bearer ${managerToken}`)
        .send(updateData)
        .expect(200);

      expect(response.body).toHaveProperty('data');
      expect(response.body.data).toHaveProperty('task');
      expect(response.body.data.task.description).toBe(updateData.description);
      expect(response.body.data.task.status).toBe(updateData.status);
    });

    it('should return 403 for member trying to update task', async () => {
      const updateData = {
        title: 'Updated by member'
      };

      const response = await request(app)
        .put(`/api/tasks/${testTask.id}`)
        .set('Authorization', `Bearer ${memberToken}`)
        .send(updateData)
        .expect(403);

      expect(response.body).toHaveProperty('message');
    });

    it('should return 404 for non-existent task', async () => {
      const updateData = {
        name: 'Updated Task'
      };

      const response = await request(app)
        .put('/api/tasks/non-existent-id')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(updateData)
        .expect(404);

      expect(response.body).toHaveProperty('message');
    });
  });

  describe('DELETE /api/tasks/:id', () => {
    it('should delete task successfully (Admin)', async () => {
      // Create a task to delete
      const taskToDelete = await prisma.task.create({
        data: {
          title: 'Task to Delete',
          description: 'This task will be deleted',
          status: 'TODO',
          priority: 'LOW',
          projectId: testProject.id,
          createdById: adminUser.id,
          billable: true
        }
      });

      const response = await request(app)
        .delete(`/api/tasks/${taskToDelete.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('message');
    });

    it('should return 403 for manager trying to delete task', async () => {
      const response = await request(app)
        .delete(`/api/tasks/${testTask.id}`)
        .set('Authorization', `Bearer ${managerToken}`)
        .expect(403);

      expect(response.body).toHaveProperty('message');
    });

    it('should return 403 for member trying to delete task', async () => {
      const response = await request(app)
        .delete(`/api/tasks/${testTask.id}`)
        .set('Authorization', `Bearer ${memberToken}`)
        .expect(403);

      expect(response.body).toHaveProperty('message');
    });

    it('should return 404 for non-existent task', async () => {
      const response = await request(app)
        .delete('/api/tasks/non-existent-id')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(404);

      expect(response.body).toHaveProperty('message');
    });
  });

  describe('POST /api/tasks/:id/comments', () => {
    it('should add comment to task successfully', async () => {
      const commentData = {
        content: 'Test comment content'
      };

      const response = await request(app)
        .post(`/api/tasks/${testTask.id}/comments`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send(commentData)
        .expect(201);

      expect(response.body).toHaveProperty('data');
      expect(response.body.data).toHaveProperty('comment');
      expect(response.body.data.comment.content).toBe(commentData.content);
      expect(response.body.data.comment.taskId).toBe(testTask.id);
    });

    it('should return 400 for invalid comment data', async () => {
      const commentData = {
        content: '' // Invalid empty content
      };

      const response = await request(app)
        .post(`/api/tasks/${testTask.id}/comments`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send(commentData)
        .expect(400); // API correctly returns 400 for validation errors

      expect(response.body).toHaveProperty('message');
    });

    it('should return 404 for non-existent task', async () => {
      const commentData = {
        content: 'Test comment'
      };

      const response = await request(app)
        .post('/api/tasks/non-existent-id/comments')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(commentData)
        .expect(404);

      expect(response.body).toHaveProperty('message');
    });
  });

  describe('POST /api/tasks/:id/worklog', () => {
    it('should add work log entry successfully', async () => {
      const worklogData = {
        hours: 4,
        description: 'Test work log entry',
        date: new Date().toISOString().split('T')[0]
      };

      const response = await request(app)
        .post(`/api/tasks/${testTask.id}/worklog`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send(worklogData)
        .expect(201);

      expect(response.body).toHaveProperty('data');
      expect(response.body.data).toHaveProperty('timeEntry');
      expect(response.body.data.timeEntry.hours).toBe(worklogData.hours);
      expect(response.body.data.timeEntry.description).toBe(worklogData.description);
      expect(response.body.data.timeEntry.taskId).toBe(testTask.id);
    });

    it('should return 400 for invalid work log data', async () => {
      const worklogData = {
        hours: -1, // Invalid negative hours
        description: 'Test work log entry'
      };

      const response = await request(app)
        .post(`/api/tasks/${testTask.id}/worklog`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send(worklogData)
        .expect(400); // API correctly returns 400 for validation errors

      expect(response.body).toHaveProperty('message');
    });

    it('should return 404 for non-existent task', async () => {
      const worklogData = {
        hours: 4,
        description: 'Test work log entry',
        date: new Date().toISOString().split('T')[0]
      };

      const response = await request(app)
        .post('/api/tasks/non-existent-id/worklog')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(worklogData)
        .expect(404);

      expect(response.body).toHaveProperty('message');
    });
  });
});