/// <reference types="node" />
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seeding...');

  // Create sample users
  const hashedPassword = await bcrypt.hash('password123', 12);

  const users = await Promise.all([
    prisma.user.upsert({
      where: { email: 'admin@example.com' },
      update: {},
      create: {
        email: 'admin@example.com',
        password: hashedPassword,
        firstName: 'Admin',
        lastName: 'User',
        role: 'ADMIN'
      }
    }),
    prisma.user.upsert({
      where: { email: 'manager@example.com' },
      update: {},
      create: {
        email: 'manager@example.com',
        password: hashedPassword,
        firstName: 'Project',
        lastName: 'Manager',
        role: 'MANAGER'
      }
    }),
    prisma.user.upsert({
      where: { email: 'developer1@example.com' },
      update: {},
      create: {
        email: 'developer1@example.com',
        password: hashedPassword,
        firstName: 'John',
        lastName: 'Developer',
        role: 'MEMBER'
      }
    }),
    prisma.user.upsert({
      where: { email: 'developer2@example.com' },
      update: {},
      create: {
        email: 'developer2@example.com',
        password: hashedPassword,
        firstName: 'Jane',
        lastName: 'Engineer',
        role: 'MEMBER'
      }
    }),
    prisma.user.upsert({
      where: { email: 'designer@example.com' },
      update: {},
      create: {
        email: 'designer@example.com',
        password: hashedPassword,
        firstName: 'Mike',
        lastName: 'Designer',
        role: 'MEMBER'
      }
    })
  ]);

  console.log('✅ Users created');

  // Create sample custom roles
  const customRoles = await Promise.all([
    prisma.customRole.upsert({
      where: { name: 'SENIOR_DEVELOPER' },
      update: {},
      create: {
        name: 'SENIOR_DEVELOPER',
        description: 'Senior developer with advanced technical skills and mentoring capabilities',
        permissions: ['read', 'write', 'delete', 'manage_tasks', 'view_analytics'],
        color: 'bg-blue-100 text-blue-800'
      }
    }),
    prisma.customRole.upsert({
      where: { name: 'JUNIOR_DEVELOPER' },
      update: {},
      create: {
        name: 'JUNIOR_DEVELOPER',
        description: 'Junior developer with basic development skills',
        permissions: ['read', 'write'],
        color: 'bg-green-100 text-green-800'
      }
    }),
    prisma.customRole.upsert({
      where: { name: 'QA_ENGINEER' },
      update: {},
      create: {
        name: 'QA_ENGINEER',
        description: 'Quality assurance engineer responsible for testing and quality control',
        permissions: ['read', 'write', 'manage_tasks'],
        color: 'bg-purple-100 text-purple-800'
      }
    }),
    prisma.customRole.upsert({
      where: { name: 'UI_UX_DESIGNER' },
      update: {},
      create: {
        name: 'UI_UX_DESIGNER',
        description: 'UI/UX designer focused on user interface and experience design',
        permissions: ['read', 'write', 'manage_projects'],
        color: 'bg-yellow-100 text-yellow-800'
      }
    }),
    prisma.customRole.upsert({
      where: { name: 'PRODUCT_MANAGER' },
      update: {},
      create: {
        name: 'PRODUCT_MANAGER',
        description: 'Product manager responsible for product strategy and roadmap',
        permissions: ['read', 'write', 'manage_projects', 'manage_users', 'view_analytics'],
        color: 'bg-red-100 text-red-800'
      }
    })
  ]);

  console.log('✅ Custom roles created');

  // Create sample projects
  const projects = await Promise.all([
    prisma.project.create({
      data: {
        name: 'E-commerce Platform',
        description: 'A modern e-commerce platform with advanced features',
        startDate: new Date('2024-01-01'),
        endDate: new Date('2024-06-30'),
        createdBy: users[1].id, // Manager
        members: {
          create: [
            { userId: users[0].id, role: 'OWNER' }, // Admin as project owner
            { userId: users[1].id, role: 'MANAGER' },
            { userId: users[2].id, role: 'MEMBER' },
            { userId: users[3].id, role: 'MEMBER' },
            { userId: users[4].id, role: 'MEMBER' }
          ]
        }
      }
    }),
    prisma.project.create({
      data: {
        name: 'Mobile App Development',
        description: 'Cross-platform mobile application for iOS and Android',
        startDate: new Date('2024-02-01'),
        endDate: new Date('2024-08-31'),
        createdBy: users[0].id, // Admin
        members: {
          create: [
            { userId: users[0].id, role: 'OWNER' },
            { userId: users[2].id, role: 'MANAGER' },
            { userId: users[3].id, role: 'MEMBER' }
          ]
        }
      }
    }),
    prisma.project.create({
      data: {
        name: 'Website Redesign',
        description: 'Complete redesign of company website',
        startDate: new Date('2024-03-01'),
        endDate: new Date('2024-05-31'),
        createdBy: users[4].id, // Designer
        members: {
          create: [
            { userId: users[0].id, role: 'OWNER' }, // Admin as project owner
            { userId: users[4].id, role: 'MANAGER' },
            { userId: users[2].id, role: 'MEMBER' },
            { userId: users[1].id, role: 'VIEWER' }
          ]
        }
      }
    })
  ]);

  console.log('✅ Projects created');

  // Create sample tasks
  const tasks = await Promise.all([
    // E-commerce Platform tasks
    prisma.task.create({
      data: {
        title: 'Design Database Schema',
        description: 'Create comprehensive database schema for e-commerce platform',
        status: 'COMPLETED',
        priority: 'HIGH',
        dueDate: new Date('2024-01-15'),
        estimatedHours: 8,
        actualHours: 8,
        billable: true, // Billable - core development work
        projectId: projects[0].id,
        createdById: users[1].id,
        assigneeId: users[2].id
      } as any
    }),
    prisma.task.create({
      data: {
        title: 'Implement User Authentication',
        description: 'Build secure user authentication system with JWT',
        status: 'IN_PROGRESS',
        priority: 'HIGH',
        dueDate: new Date('2024-02-15'),
        estimatedHours: 12,
        actualHours: 6,
        billable: true, // Billable - core development work
        projectId: projects[0].id,
        createdById: users[1].id,
        assigneeId: users[2].id
      } as any
    }),
    prisma.task.create({
      data: {
        title: 'Create Product Catalog',
        description: 'Design and implement product catalog with search functionality',
        status: 'TODO',
        priority: 'MEDIUM',
        dueDate: new Date('2024-03-15'),
        estimatedHours: 16,
        actualHours: 0,
        billable: true, // Billable - core development work
        projectId: projects[0].id,
        createdById: users[1].id,
        assigneeId: users[3].id
      } as any
    }),
    prisma.task.create({
      data: {
        title: 'Design UI/UX Mockups',
        description: 'Create wireframes and mockups for the e-commerce platform',
        status: 'COMPLETED',
        priority: 'MEDIUM',
        dueDate: new Date('2024-01-30'),
        estimatedHours: 20,
        actualHours: 20,
        billable: true, // Billable - design work
        projectId: projects[0].id,
        createdById: users[1].id,
        assigneeId: users[4].id
      } as any
    }),

    // Mobile App tasks
    prisma.task.create({
      data: {
        title: 'Setup React Native Project',
        description: 'Initialize React Native project with proper configuration',
        status: 'COMPLETED',
        priority: 'HIGH',
        dueDate: new Date('2024-02-10'),
        estimatedHours: 4,
        actualHours: 4,
        billable: false, // Non-billable - setup work
        projectId: projects[1].id,
        createdById: users[2].id,
        assigneeId: users[2].id
      } as any
    }),
    prisma.task.create({
      data: {
        title: 'Implement Navigation',
        description: 'Set up navigation structure using React Navigation',
        status: 'IN_PROGRESS',
        priority: 'HIGH',
        dueDate: new Date('2024-02-25'),
        estimatedHours: 8,
        actualHours: 5,
        billable: true, // Billable - development work
        projectId: projects[1].id,
        createdById: users[2].id,
        assigneeId: users[3].id
      } as any
    }),
    prisma.task.create({
      data: {
        title: 'Design App Icons',
        description: 'Create app icons for different platforms and sizes',
        status: 'TODO',
        priority: 'LOW',
        dueDate: new Date('2024-03-10'),
        estimatedHours: 6,
        actualHours: 0,
        billable: true, // Billable - design work
        projectId: projects[1].id,
        createdById: users[2].id,
        assigneeId: users[4].id
      } as any
    }),

    // Website Redesign tasks
    prisma.task.create({
      data: {
        title: 'Analyze Current Website',
        description: 'Review current website and identify improvement areas',
        status: 'COMPLETED',
        priority: 'MEDIUM',
        dueDate: new Date('2024-03-10'),
        estimatedHours: 4,
        actualHours: 4,
        billable: false, // Non-billable - analysis work
        projectId: projects[2].id,
        createdById: users[4].id,
        assigneeId: users[4].id
      } as any
    }),
    prisma.task.create({
      data: {
        title: 'Create New Design Mockups',
        description: 'Design new website layouts and mockups',
        status: 'IN_PROGRESS',
        priority: 'HIGH',
        dueDate: new Date('2024-03-25'),
        estimatedHours: 15,
        actualHours: 0,
        billable: true, // Billable - design work
        projectId: projects[2].id,
        createdById: users[4].id,
        assigneeId: users[4].id,
        storyPoints: 3
      } as any
    }),
    prisma.task.create({
      data: {
        title: 'Implement Responsive Design',
        description: 'Build responsive website using modern CSS frameworks',
        status: 'TODO',
        priority: 'HIGH',
        dueDate: new Date('2024-04-15'),
        estimatedHours: 20,
        actualHours: 0,
        billable: true, // Billable - development work
        projectId: projects[2].id,
        createdById: users[4].id,
        assigneeId: users[2].id
      } as any
    })
  ]);

  console.log('✅ Tasks created');

  // Create sample comments
  const comments = await Promise.all([
    prisma.comment.create({
      data: {
        content: 'Database schema looks good! Should we add indexes for better performance?',
        taskId: tasks[0].id,
        userId: users[2].id
      }
    }),
    prisma.comment.create({
      data: {
        content: 'Great work on the authentication system. The JWT implementation is solid.',
        taskId: tasks[1].id,
        userId: users[1].id
      }
    }),
    prisma.comment.create({
      data: {
        content: 'I\'ve started working on the product catalog. Will need some clarification on the search requirements.',
        taskId: tasks[2].id,
        userId: users[3].id
      }
    })
  ]);

  console.log('✅ Comments created');

  // Create sample time entries
  const timeEntries = await Promise.all([
    prisma.timeEntry.create({
      data: {
        description: 'Database schema design and implementation',
        hours: 8,
        date: new Date('2024-01-15'),
        billable: true, // Billable - matches parent task
        taskId: tasks[0].id,
        projectId: projects[0].id,
        userId: users[2].id
      } as any
    }),
    prisma.timeEntry.create({
      data: {
        description: 'JWT authentication setup and testing',
        hours: 6,
        date: new Date('2024-02-10'),
        billable: true, // Billable - matches parent task
        taskId: tasks[1].id,
        projectId: projects[0].id,
        userId: users[2].id
      } as any
    }),
    prisma.timeEntry.create({
      data: {
        description: 'React Native project initialization',
        hours: 4,
        date: new Date('2024-02-10'),
        billable: false, // Non-billable - matches parent task
        taskId: tasks[4].id,
        projectId: projects[1].id,
        userId: users[2].id
      } as any
    }),
    prisma.timeEntry.create({
      data: {
        description: 'Navigation setup and testing',
        hours: 5,
        date: new Date('2024-02-20'),
        billable: true, // Billable - matches parent task
        taskId: tasks[5].id,
        projectId: projects[1].id,
        userId: users[3].id
      } as any
    }),
    prisma.timeEntry.create({
      data: {
        description: 'Website analysis and documentation',
        hours: 4,
        date: new Date('2024-03-10'),
        billable: false, // Non-billable - matches parent task
        taskId: tasks[7].id,
        projectId: projects[2].id,
        userId: users[4].id
      } as any
    })
  ]);

  console.log('✅ Time entries created');

  // Create sample milestones
  const milestones = await Promise.all([
    prisma.milestone.create({
      data: {
        title: 'Database Design Complete',
        description: 'Database schema finalized and implemented',
        dueDate: new Date('2024-01-20'),
        completed: true,
        completedAt: new Date('2024-01-15'),
        projectId: projects[0].id
      }
    }),
    prisma.milestone.create({
      data: {
        title: 'Authentication System Ready',
        description: 'User authentication and authorization complete',
        dueDate: new Date('2024-02-20'),
        completed: false,
        projectId: projects[0].id
      }
    }),
    prisma.milestone.create({
      data: {
        title: 'Project Setup Complete',
        description: 'React Native project initialized and configured',
        dueDate: new Date('2024-02-15'),
        completed: true,
        completedAt: new Date('2024-02-10'),
        projectId: projects[1].id
      }
    }),
    prisma.milestone.create({
      data: {
        title: 'Design Phase Complete',
        description: 'All design mockups and wireframes ready',
        dueDate: new Date('2024-03-30'),
        completed: false,
        projectId: projects[2].id
      }
    })
  ]);

  console.log('✅ Milestones created');

  // Create sample notifications
  const notifications = await Promise.all([
    prisma.notification.create({
      data: {
        title: 'Task Assigned',
        message: 'You have been assigned to task: Design Database Schema',
        type: 'TASK_ASSIGNED',
        userId: users[2].id
      }
    }),
    prisma.notification.create({
      data: {
        title: 'New Comment',
        message: 'New comment on task: Implement User Authentication',
        type: 'COMMENT_ADDED',
        userId: users[2].id
      }
    }),
    prisma.notification.create({
      data: {
        title: 'Project Updated',
        message: 'E-commerce Platform project has been updated',
        type: 'PROJECT_UPDATED',
        userId: users[1].id
      }
    })
  ]);

  console.log('✅ Notifications created');

  // Create sample chat messages
  const messages = await Promise.all([
    // E-commerce Platform messages
    prisma.message.create({
      data: {
        content: 'Hey team! I\'ve just started working on the database schema design. Should we use PostgreSQL or MySQL for this project?',
        projectId: projects[0].id,
        senderId: users[1].id, // Manager
        readBy: [users[1].id, users[2].id, users[3].id, users[4].id]
      } as any
    }),
    prisma.message.create({
      data: {
        content: 'I recommend PostgreSQL for better JSON support and scalability. It will handle our product catalog data much better.',
        projectId: projects[0].id,
        senderId: users[2].id, // Developer 1
        readBy: [users[1].id, users[2].id, users[3].id, users[4].id]
      } as any
    }),
    prisma.message.create({
      data: {
        content: 'Agreed! PostgreSQL is perfect for this. I\'ll start setting up the database with proper indexes for search functionality.',
        projectId: projects[0].id,
        senderId: users[3].id, // Developer 2
        readBy: [users[1].id, users[2].id, users[3].id, users[4].id]
      } as any
    }),
    prisma.message.create({
      data: {
        content: 'Great! While you work on the database, I\'ll create the UI mockups for the product catalog. Should we go with a grid or list view?',
        projectId: projects[0].id,
        senderId: users[4].id, // Designer
        readBy: [users[1].id, users[2].id, users[3].id, users[4].id]
      } as any
    }),
    prisma.message.create({
      data: {
        content: 'I think a grid view would be better for product discovery. We can add filters and search on the left sidebar.',
        projectId: projects[0].id,
        senderId: users[1].id, // Manager
        readBy: [users[1].id, users[2].id, users[3].id, users[4].id]
      } as any
    }),
    prisma.message.create({
      data: {
        content: 'Perfect! I\'ll design both grid and list views with toggle functionality. Also adding a quick view modal for product details.',
        projectId: projects[0].id,
        senderId: users[4].id, // Designer
        readBy: [users[1].id, users[2].id, users[3].id, users[4].id]
      } as any
    }),

    // Mobile App messages
    prisma.message.create({
      data: {
        content: 'Team, I\'ve initialized the React Native project. We\'re using Expo for faster development. Should we start with navigation setup?',
        projectId: projects[1].id,
        senderId: users[2].id, // Developer 1
        readBy: [users[0].id, users[2].id, users[3].id]
      } as any
    }),
    prisma.message.create({
      data: {
        content: 'Yes, let\'s set up React Navigation v6. I\'ll handle the bottom tab navigation and stack navigators.',
        projectId: projects[1].id,
        senderId: users[3].id, // Developer 2
        readBy: [users[0].id, users[2].id, users[3].id]
      } as any
    }),
    prisma.message.create({
      data: {
        content: 'Great! I\'ll work on the app icons and splash screen. What color scheme should we use?',
        projectId: projects[1].id,
        senderId: users[4].id, // Designer
        readBy: [users[0].id, users[2].id, users[3].id]
      } as any
    }),
    prisma.message.create({
      data: {
        content: 'Let\'s go with a modern blue and white theme. Clean and professional look.',
        projectId: projects[1].id,
        senderId: users[0].id, // Admin
        readBy: [users[0].id, users[2].id, users[3].id]
      } as any
    }),

    // Website Redesign messages
    prisma.message.create({
      data: {
        content: 'Hi everyone! I\'ve completed the website analysis. The current site needs major improvements in UX and mobile responsiveness.',
        projectId: projects[2].id,
        senderId: users[4].id, // Designer
        readBy: [users[0].id, users[2].id, users[4].id]
      } as any
    }),
    prisma.message.create({
      data: {
        content: 'Thanks for the analysis! What\'s your recommendation for the new design approach?',
        projectId: projects[2].id,
        senderId: users[0].id, // Admin
        readBy: [users[0].id, users[2].id, users[4].id]
      } as any
    }),
    prisma.message.create({
      data: {
        content: 'I suggest we go with a modern, minimalist design using Tailwind CSS. Focus on speed and accessibility.',
        projectId: projects[2].id,
        senderId: users[4].id, // Designer
        readBy: [users[0].id, users[2].id, users[4].id]
      } as any
    }),
    prisma.message.create({
      data: {
        content: 'Sounds perfect! I\'ll start with the responsive layout and component structure.',
        projectId: projects[2].id,
        senderId: users[2].id, // Developer 1
        readBy: [users[0].id, users[2].id, users[4].id]
      } as any
    }),
    prisma.message.create({
      data: {
        content: 'I\'ll create the design mockups in Figma and share the link with you all.',
        projectId: projects[2].id,
        senderId: users[4].id, // Designer
        readBy: [users[0].id, users[2].id, users[4].id]
      } as any
    })
  ]);

  console.log('✅ Chat messages created');

  console.log('🎉 Database seeding completed successfully!');
  console.log('\n📋 Sample Data Summary:');
  console.log(`- Users: ${users.length}`);
  console.log(`- Custom Roles: ${customRoles.length}`);
  console.log(`- Projects: ${projects.length}`);
  console.log(`- Tasks: ${tasks.length} (with billable status)`);
  console.log(`- Comments: ${comments.length}`);
  console.log(`- Time Entries: ${timeEntries.length} (with billable status)`);
  console.log(`- Milestones: ${milestones.length}`);
  console.log(`- Notifications: ${notifications.length}`);
  console.log(`- Chat Messages: ${messages.length}`);
  
  console.log('\n💰 Billable Tasks Sample:');
  console.log('- Most development and design tasks are marked as billable');
  console.log('- Setup and analysis tasks are marked as non-billable');
  console.log('- Time entries inherit billable status from their parent tasks');
  
  console.log('\n💬 Chat Features Sample:');
  console.log('- Real-time messaging with read receipts');
  console.log('- Role-based message permissions');
  console.log('- Typing indicators and notifications');
  console.log('- Project-specific chat rooms');
  
  console.log('\n🔑 Sample Login Credentials:');
  console.log('Admin: admin@example.com / password123');
  console.log('Manager: manager@example.com / password123');
  console.log('Developer 1: developer1@example.com / password123');
  console.log('Developer 2: developer2@example.com / password123');
  console.log('Designer: designer@example.com / password123');
}

main()
  .catch((e) => {
    console.error('❌ Error during seeding:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  }); 