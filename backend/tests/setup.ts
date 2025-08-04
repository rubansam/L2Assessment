import { PrismaClient } from '@prisma/client';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

// Create a test database client using the main database
const prisma = new PrismaClient({
  datasources: {
    db: {
      url: process.env.DATABASE_URL
    }
  }
});

// Global test setup
beforeAll(async () => {
  // Connect to database
  await prisma.$connect();
  
  // Clean up test data (only delete test data, not all data) - delete in correct order
  // Use try-catch to handle cases where data might not exist
  try {
    await prisma.$transaction([
      prisma.message.deleteMany({
        where: {
          content: {
            contains: 'Test'
          }
        }
      }),
      prisma.notification.deleteMany({
        where: {
          title: {
            contains: 'Test'
          }
        }
      }),
      prisma.timeEntry.deleteMany({
        where: {
          description: {
            contains: 'Test'
          }
        }
      }),
      prisma.comment.deleteMany({
        where: {
          content: {
            contains: 'Test'
          }
        }
      }),
      prisma.task.deleteMany({
        where: {
          title: {
            contains: 'Test'
          }
        }
      }),
      prisma.projectMember.deleteMany({
        where: {
          project: {
            name: {
              contains: 'Test'
            }
          }
        }
      }),
      prisma.project.deleteMany({
        where: {
          name: {
            contains: 'Test'
          }
        }
      }),
    ]);

    // Only delete test users if they exist and are not referenced by other projects
    const testUsers = await prisma.user.findMany({
      where: {
        email: {
          in: ['admin@test.com', 'manager@test.com', 'member@test.com', 'test@example.com', 'test2@example.com', 'test3@example.com']
        }
      },
      include: {
        createdProjects: true
      }
    });

    // Only delete users that don't have any projects
    const usersToDelete = testUsers.filter(user => user.createdProjects.length === 0);
    if (usersToDelete.length > 0) {
      await prisma.user.deleteMany({
        where: {
          id: {
            in: usersToDelete.map(user => user.id)
          }
        }
      });
    }
  } catch (error) {
    console.log('Cleanup error (this is normal if no test data exists):', (error as Error).message);
  }
});

// Global test teardown
afterAll(async () => {
  // Clean up test data - delete in correct order
  try {
    await prisma.$transaction([
      prisma.message.deleteMany({
        where: {
          content: {
            contains: 'Test'
          }
        }
      }),
      prisma.notification.deleteMany({
        where: {
          title: {
            contains: 'Test'
          }
        }
      }),
      prisma.timeEntry.deleteMany({
        where: {
          description: {
            contains: 'Test'
          }
        }
      }),
      prisma.comment.deleteMany({
        where: {
          content: {
            contains: 'Test'
          }
        }
      }),
      prisma.task.deleteMany({
        where: {
          title: {
            contains: 'Test'
          }
        }
      }),
      prisma.projectMember.deleteMany({
        where: {
          project: {
            name: {
              contains: 'Test'
            }
          }
        }
      }),
      prisma.project.deleteMany({
        where: {
          name: {
            contains: 'Test'
          }
        }
      }),
    ]);

    // Only delete test users if they exist and are not referenced by other projects
    const testUsers = await prisma.user.findMany({
      where: {
        email: {
          in: ['admin@test.com', 'manager@test.com', 'member@test.com', 'test@example.com', 'test2@example.com', 'test3@example.com']
        }
      },
      include: {
        createdProjects: true
      }
    });

    // Only delete users that don't have any projects
    const usersToDelete = testUsers.filter(user => user.createdProjects.length === 0);
    if (usersToDelete.length > 0) {
      await prisma.user.deleteMany({
        where: {
          id: {
            in: usersToDelete.map(user => user.id)
          }
        }
      });
    }
  } catch (error) {
    console.log('Cleanup error (this is normal if no test data exists):', (error as Error).message);
  }
  
  await prisma.$disconnect();
});

// Export prisma client for use in tests
export { prisma };

// Global test utilities
export const createTestUser = async (userData: any = {}) => {
  const defaultUser = {
    email: 'test@example.com',
    password: 'password123',
    firstName: 'Test',
    lastName: 'User',
    role: 'ADMIN',
    ...userData
  };

  return await prisma.user.create({
    data: defaultUser
  });
};

export const createTestProject = async (projectData: any = {}, createdBy: string) => {
  const defaultProject = {
    name: 'Test Project',
    description: 'Test project description',
    status: 'ACTIVE',
    startDate: new Date(),
    endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    createdBy,
    ...projectData
  };

  return await prisma.project.create({
    data: defaultProject
  });
};

export const createTestTask = async (taskData: any = {}, projectId: string, createdBy: string) => {
  const defaultTask = {
    title: 'Test Task',
    description: 'Test task description',
    status: 'TODO',
    priority: 'MEDIUM',
    estimatedHours: 8,
    projectId,
    createdById: createdBy,
    billable: true,
    ...taskData
  };

  return await prisma.task.create({
    data: defaultTask
  });
};

export const createTestTimeEntry = async (timeEntryData: any = {}, taskId: string, userId: string) => {
  const defaultTimeEntry = {
    hours: 4,
    description: 'Test time entry',
    date: new Date(),
    taskId,
    userId,
    billable: true,
    ...timeEntryData
  };

  return await prisma.timeEntry.create({
    data: defaultTimeEntry
  });
};

export const createTestNotification = async (notificationData: any = {}, userId: string) => {
  const defaultNotification = {
    type: 'TASK_ASSIGNED',
    title: 'Test Notification',
    message: 'Test notification message',
    userId,
    read: false,
    ...notificationData
  };

  return await prisma.notification.create({
    data: defaultNotification
  });
};

export const createTestMessage = async (messageData: any = {}, projectId: string, senderId: string) => {
  const defaultMessage = {
    content: 'Test message content',
    projectId,
    senderId,
    readBy: [],
    ...messageData
  };

  return await prisma.message.create({
    data: defaultMessage
  });
};

// Mock JWT token generation
export const generateTestToken = (userId: string) => {
  const jwt = require('jsonwebtoken');
  return jwt.sign({ userId }, process.env.JWT_SECRET || 'test-secret', { expiresIn: '1h' });
};

// Mock bcrypt password hashing
export const hashPassword = async (password: string) => {
  const bcrypt = require('bcryptjs');
  return await bcrypt.hash(password, 10);
};

// Test database cleanup utility
export const cleanupTestData = async () => {
  await prisma.$transaction([
    prisma.message.deleteMany({
      where: {
        content: {
          contains: 'Test'
        }
      }
    }),
    prisma.notification.deleteMany({
      where: {
        title: {
          contains: 'Test'
        }
      }
    }),
    prisma.timeEntry.deleteMany({
      where: {
        description: {
          contains: 'Test'
        }
      }
    }),
    prisma.comment.deleteMany({
      where: {
        content: {
          contains: 'Test'
        }
      }
    }),
    prisma.task.deleteMany({
      where: {
        title: {
          contains: 'Test'
        }
      }
    }),
    prisma.projectMember.deleteMany({
      where: {
        project: {
          name: {
            contains: 'Test'
          }
        }
      }
    }),
    prisma.project.deleteMany({
      where: {
        name: {
          contains: 'Test'
        }
      }
    }),
    prisma.user.deleteMany({
      where: {
        email: {
          in: ['admin@test.com', 'manager@test.com', 'member@test.com', 'test@example.com']
        }
      }
    }),
  ]);
};

// Test data seeding utility
export const seedTestData = async () => {
  // Create test users
  const adminUser = await createTestUser({
    email: 'admin@test.com',
    firstName: 'Admin',
    lastName: 'User',
    role: 'ADMIN'
  });

  const managerUser = await createTestUser({
    email: 'manager@test.com',
    firstName: 'Manager',
    lastName: 'User',
    role: 'MANAGER'
  });

  const memberUser = await createTestUser({
    email: 'member@test.com',
    firstName: 'Member',
    lastName: 'User',
    role: 'MEMBER'
  });

  // Create test project
  const project = await createTestProject({
    name: 'Test Project',
    description: 'Test project for testing',
    status: 'ACTIVE'
  }, adminUser.id);

  // Add users to project
  await prisma.projectMember.createMany({
    data: [
      {
        projectId: project.id,
        userId: adminUser.id,
        role: 'OWNER'
      },
      {
        projectId: project.id,
        userId: managerUser.id,
        role: 'MANAGER'
      },
      {
        projectId: project.id,
        userId: memberUser.id,
        role: 'MEMBER'
      }
    ]
  });

  // Create test task
  const task = await createTestTask({
    title: 'Test Task',
    description: 'Test task for testing',
    status: 'TODO',
    priority: 'HIGH'
  }, project.id, adminUser.id);

  return {
    adminUser,
    managerUser,
    memberUser,
    project,
    task
  };
}; 