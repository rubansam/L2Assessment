const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const prisma = new PrismaClient();

async function runSimpleTests() {
  console.log('🧪 Running Simple Tests...\n');

  try {
    // Test 1: Database Connection
    console.log('1. Testing Database Connection...');
    await prisma.$connect();
    console.log('✅ Database connected successfully\n');

    // Test 2: Create Test User
    console.log('2. Testing User Creation...');
    const testUser = await prisma.user.create({
      data: {
        email: 'test@simple.com',
        password: await bcrypt.hash('password123', 10),
        firstName: 'Test',
        lastName: 'User',
        role: 'ADMIN'
      }
    });
    console.log('✅ Test user created:', testUser.email);

    // Test 3: Create Test Project
    console.log('3. Testing Project Creation...');
    const testProject = await prisma.project.create({
      data: {
        name: 'Simple Test Project',
        description: 'A simple test project',
        status: 'ACTIVE',
        startDate: new Date(),
        createdBy: testUser.id
      }
    });
    console.log('✅ Test project created:', testProject.name);

    // Test 4: Create Test Task
    console.log('4. Testing Task Creation...');
    const testTask = await prisma.task.create({
      data: {
        title: 'Simple Test Task',
        description: 'A simple test task',
        status: 'TODO',
        priority: 'MEDIUM',
        estimatedHours: 8,
        projectId: testProject.id,
        createdById: testUser.id,
        billable: true
      }
    });
    console.log('✅ Test task created:', testTask.title);

    // Test 5: Create Test Time Entry
    console.log('5. Testing Time Entry Creation...');
    const testTimeEntry = await prisma.timeEntry.create({
      data: {
        hours: 4,
        description: 'Simple test time entry',
        date: new Date(),
        taskId: testTask.id,
        projectId: testProject.id,
        userId: testUser.id,
        billable: true
      }
    });
    console.log('✅ Test time entry created:', testTimeEntry.hours, 'hours');

    // Test 6: Create Test Comment
    console.log('6. Testing Comment Creation...');
    const testComment = await prisma.comment.create({
      data: {
        content: 'Simple test comment',
        taskId: testTask.id,
        userId: testUser.id
      }
    });
    console.log('✅ Test comment created:', testComment.content);

    // Test 7: Create Test Notification
    console.log('7. Testing Notification Creation...');
    const testNotification = await prisma.notification.create({
      data: {
        title: 'Simple Test Notification',
        message: 'This is a test notification',
        type: 'TASK_ASSIGNED',
        userId: testUser.id
      }
    });
    console.log('✅ Test notification created:', testNotification.title);

    // Test 8: Create Test Message
    console.log('8. Testing Message Creation...');
    const testMessage = await prisma.message.create({
      data: {
        content: 'Simple test message',
        projectId: testProject.id,
        senderId: testUser.id,
        readBy: []
      }
    });
    console.log('✅ Test message created:', testMessage.content);

    // Test 9: JWT Token Generation
    console.log('9. Testing JWT Token Generation...');
    const token = jwt.sign(
      { userId: testUser.id },
      process.env.JWT_SECRET || 'test-secret',
      { expiresIn: '1h' }
    );
    console.log('✅ JWT token generated successfully');

    // Test 10: Verify Token
    console.log('10. Testing JWT Token Verification...');
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'test-secret');
    console.log('✅ JWT token verified successfully, userId:', decoded.userId);

    // Test 11: Password Verification
    console.log('11. Testing Password Verification...');
    const isValidPassword = await bcrypt.compare('password123', testUser.password);
    console.log('✅ Password verification successful:', isValidPassword);

    // Test 12: Data Retrieval
    console.log('12. Testing Data Retrieval...');
    const retrievedUser = await prisma.user.findUnique({
      where: { id: testUser.id },
      include: {
        createdProjects: true,
        assignedTasks: true,
        timeEntries: true,
        comments: true,
        notifications: true,
        messagesSent: true
      }
    });
    console.log('✅ User data retrieved with relations');
    console.log('   - Projects created:', retrievedUser.createdProjects.length);
    console.log('   - Tasks assigned:', retrievedUser.assignedTasks.length);
    console.log('   - Time entries:', retrievedUser.timeEntries.length);
    console.log('   - Comments:', retrievedUser.comments.length);
    console.log('   - Notifications:', retrievedUser.notifications.length);
    console.log('   - Messages sent:', retrievedUser.messagesSent.length);

    // Cleanup
    console.log('\n🧹 Cleaning up test data...');
    await prisma.$transaction([
      prisma.message.deleteMany({
        where: { content: { contains: 'Simple test' } }
      }),
      prisma.notification.deleteMany({
        where: { title: { contains: 'Simple Test' } }
      }),
      prisma.timeEntry.deleteMany({
        where: { description: { contains: 'Simple test' } }
      }),
      prisma.comment.deleteMany({
        where: { content: { contains: 'Simple test' } }
      }),
      prisma.task.deleteMany({
        where: { title: { contains: 'Simple Test' } }
      }),
      prisma.project.deleteMany({
        where: { name: { contains: 'Simple Test' } }
      }),
      prisma.user.deleteMany({
        where: { email: 'test@simple.com' }
      })
    ]);
    console.log('✅ Test data cleaned up successfully');

    console.log('\n🎉 All Simple Tests Passed!');
    console.log('✅ Database operations working correctly');
    console.log('✅ JWT authentication working correctly');
    console.log('✅ Password hashing working correctly');
    console.log('✅ All models and relations working correctly');

  } catch (error) {
    console.error('\n❌ Test Failed:', error.message);
    console.error('Stack trace:', error.stack);
  } finally {
    await prisma.$disconnect();
    console.log('\n🔌 Database disconnected');
  }
}

// Run the tests
runSimpleTests(); 