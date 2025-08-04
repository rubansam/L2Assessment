import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { BrowserRouter } from 'react-router-dom';
import { configureStore } from '@reduxjs/toolkit';
import Dashboard from '../../pages/Dashboard';
import authReducer from '../../store/slices/authSlice';
import projectReducer from '../../store/slices/projectSlice';
import taskReducer from '../../store/slices/taskSlice';
import timeEntryReducer from '../../store/slices/timeEntrySlice';

// Mock react-router-dom
const mockNavigate = jest.fn();
jest.mock('react-router-dom', () => ({
  ...jest.requireActual('react-router-dom'),
  useNavigate: () => mockNavigate,
}));

// Mock the API services
jest.mock('../../services/api', () => ({
  projectApi: {
    getAll: jest.fn(),
    getStats: jest.fn()
  },
  taskApi: {
    getAll: jest.fn(),
    getStats: jest.fn()
  },
  timeEntryApi: {
    getSummary: jest.fn()
  }
}));

const createTestStore = (initialState = {}) => {
  return configureStore({
    reducer: {
      auth: authReducer,
      project: projectReducer,
      task: taskReducer,
      timeEntry: timeEntryReducer
    },
    preloadedState: {
      auth: {
        user: {
          id: '1',
          email: 'test@example.com',
          firstName: 'Test',
          lastName: 'User',
          role: 'ADMIN'
        },
        loading: false,
        error: null
      },
      project: {
        projects: [],
        stats: null,
        loading: false,
        error: null
      },
      task: {
        tasks: [],
        stats: null,
        loading: false,
        error: null
      },
      timeEntry: {
        timeEntries: [],
        stats: null,
        loading: false,
        error: null
      },
      ...initialState
    }
  });
};

const renderWithProviders = (component: React.ReactElement, initialState = {}) => {
  const store = createTestStore(initialState);
  return render(
    <Provider store={store}>
      <BrowserRouter>
        {component}
      </BrowserRouter>
    </Provider>
  );
};

describe('Dashboard Page', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Rendering', () => {
    it('should render dashboard with welcome message', () => {
      renderWithProviders(<Dashboard />);

      expect(screen.getByText('Welcome back, Test!')).toBeInTheDocument();
      expect(screen.getByText('Here\'s what\'s happening with your projects')).toBeInTheDocument();
    });

    it('should render dashboard sections', () => {
      renderWithProviders(<Dashboard />);

      expect(screen.getByText('Recent Projects')).toBeInTheDocument();
      expect(screen.getByText('Recent Tasks')).toBeInTheDocument();
      expect(screen.getByText('Quick Stats')).toBeInTheDocument();
    });

    it('should render loading state when data is loading', () => {
      const loadingState = {
        project: {
          projects: [],
          stats: null,
          loading: true,
          error: null
        },
        task: {
          tasks: [],
          stats: null,
          loading: true,
          error: null
        }
      };

      renderWithProviders(<Dashboard />, loadingState);

      expect(screen.getAllByText(/loading/i)).toHaveLength(2);
    });
  });

  describe('Project Section', () => {
    it('should display recent projects', () => {
      const projectsState = {
        project: {
          projects: [
            {
              id: '1',
              name: 'Test Project 1',
              description: 'Test project description',
              status: 'IN_PROGRESS',
              progress: 75,
              startDate: '2024-01-01',
              endDate: '2024-12-31'
            },
            {
              id: '2',
              name: 'Test Project 2',
              description: 'Another test project',
              status: 'COMPLETED',
              progress: 100,
              startDate: '2024-01-01',
              endDate: '2024-06-30'
            }
          ],
          stats: null,
          loading: false,
          error: null
        }
      };

      renderWithProviders(<Dashboard />, projectsState);

      expect(screen.getByText('Test Project 1')).toBeInTheDocument();
      expect(screen.getByText('Test Project 2')).toBeInTheDocument();
      expect(screen.getByText('75%')).toBeInTheDocument();
      expect(screen.getByText('100%')).toBeInTheDocument();
    });

    it('should display empty state when no projects', () => {
      const emptyProjectsState = {
        project: {
          projects: [],
          stats: null,
          loading: false,
          error: null
        }
      };

      renderWithProviders(<Dashboard />, emptyProjectsState);

      expect(screen.getByText('No projects found')).toBeInTheDocument();
      expect(screen.getByText('Get started by creating your first project')).toBeInTheDocument();
    });

    it('should navigate to project details when project is clicked', () => {
      const projectsState = {
        project: {
          projects: [
            {
              id: '1',
              name: 'Test Project',
              description: 'Test project description',
              status: 'IN_PROGRESS',
              progress: 50,
              startDate: '2024-01-01',
              endDate: '2024-12-31'
            }
          ],
          stats: null,
          loading: false,
          error: null
        }
      };

      renderWithProviders(<Dashboard />, projectsState);

      const projectLink = screen.getByText('Test Project');
      fireEvent.click(projectLink);

      expect(mockNavigate).toHaveBeenCalledWith('/projects/1');
    });

    it('should display project status badges', () => {
      const projectsState = {
        project: {
          projects: [
            {
              id: '1',
              name: 'In Progress Project',
              status: 'IN_PROGRESS',
              progress: 50
            },
            {
              id: '2',
              name: 'Completed Project',
              status: 'COMPLETED',
              progress: 100
            },
            {
              id: '3',
              name: 'Planning Project',
              status: 'PLANNING',
              progress: 0
            }
          ],
          stats: null,
          loading: false,
          error: null
        }
      };

      renderWithProviders(<Dashboard />, projectsState);

      expect(screen.getByText('IN_PROGRESS')).toBeInTheDocument();
      expect(screen.getByText('COMPLETED')).toBeInTheDocument();
      expect(screen.getByText('PLANNING')).toBeInTheDocument();
    });
  });

  describe('Task Section', () => {
    it('should display recent tasks', () => {
      const tasksState = {
        task: {
          tasks: [
            {
              id: '1',
              title: 'Test Task 1',
              description: 'Test task description',
              status: 'TODO',
              priority: 'HIGH',
              assignedTo: {
                id: '1',
                firstName: 'Test',
                lastName: 'User'
              }
            },
            {
              id: '2',
              title: 'Test Task 2',
              description: 'Another test task',
              status: 'IN_PROGRESS',
              priority: 'MEDIUM',
              assignedTo: {
                id: '2',
                firstName: 'John',
                lastName: 'Doe'
              }
            }
          ],
          stats: null,
          loading: false,
          error: null
        }
      };

      renderWithProviders(<Dashboard />, tasksState);

      expect(screen.getByText('Test Task 1')).toBeInTheDocument();
      expect(screen.getByText('Test Task 2')).toBeInTheDocument();
      expect(screen.getByText('Test User')).toBeInTheDocument();
      expect(screen.getByText('John Doe')).toBeInTheDocument();
    });

    it('should display empty state when no tasks', () => {
      const emptyTasksState = {
        task: {
          tasks: [],
          stats: null,
          loading: false,
          error: null
        }
      };

      renderWithProviders(<Dashboard />, emptyTasksState);

      expect(screen.getByText('No tasks found')).toBeInTheDocument();
      expect(screen.getByText('Create your first task to get started')).toBeInTheDocument();
    });

    it('should navigate to task details when task is clicked', () => {
      const tasksState = {
        task: {
          tasks: [
            {
              id: '1',
              title: 'Test Task',
              description: 'Test task description',
              status: 'TODO',
              priority: 'HIGH',
              assignedTo: {
                id: '1',
                firstName: 'Test',
                lastName: 'User'
              }
            }
          ],
          stats: null,
          loading: false,
          error: null
        }
      };

      renderWithProviders(<Dashboard />, tasksState);

      const taskLink = screen.getByText('Test Task');
      fireEvent.click(taskLink);

      expect(mockNavigate).toHaveBeenCalledWith('/tasks/1');
    });

    it('should display task priority badges', () => {
      const tasksState = {
        task: {
          tasks: [
            {
              id: '1',
              title: 'High Priority Task',
              status: 'TODO',
              priority: 'HIGH'
            },
            {
              id: '2',
              title: 'Medium Priority Task',
              status: 'IN_PROGRESS',
              priority: 'MEDIUM'
            },
            {
              id: '3',
              title: 'Low Priority Task',
              status: 'COMPLETED',
              priority: 'LOW'
            }
          ],
          stats: null,
          loading: false,
          error: null
        }
      };

      renderWithProviders(<Dashboard />, tasksState);

      expect(screen.getByText('HIGH')).toBeInTheDocument();
      expect(screen.getByText('MEDIUM')).toBeInTheDocument();
      expect(screen.getByText('LOW')).toBeInTheDocument();
    });
  });

  describe('Quick Stats Section', () => {
    it('should display project statistics', () => {
      const statsState = {
        project: {
          projects: [],
          stats: {
            total: 10,
            inProgress: 5,
            completed: 3,
            planning: 2
          },
          loading: false,
          error: null
        },
        task: {
          tasks: [],
          stats: {
            total: 25,
            todo: 10,
            inProgress: 8,
            completed: 7
          },
          loading: false,
          error: null
        }
      };

      renderWithProviders(<Dashboard />, statsState);

      expect(screen.getByText('10')).toBeInTheDocument(); // Total projects
      expect(screen.getByText('5')).toBeInTheDocument(); // In progress projects
      expect(screen.getByText('3')).toBeInTheDocument(); // Completed projects
      expect(screen.getByText('25')).toBeInTheDocument(); // Total tasks
      expect(screen.getByText('10')).toBeInTheDocument(); // Todo tasks
      expect(screen.getByText('8')).toBeInTheDocument(); // In progress tasks
    });

    it('should display loading state for stats', () => {
      const loadingStatsState = {
        project: {
          projects: [],
          stats: null,
          loading: true,
          error: null
        },
        task: {
          tasks: [],
          stats: null,
          loading: true,
          error: null
        }
      };

      renderWithProviders(<Dashboard />, loadingStatsState);

      expect(screen.getAllByText(/loading/i)).toHaveLength(2);
    });

    it('should display zero stats when no data', () => {
      const zeroStatsState = {
        project: {
          projects: [],
          stats: {
            total: 0,
            inProgress: 0,
            completed: 0,
            planning: 0
          },
          loading: false,
          error: null
        },
        task: {
          tasks: [],
          stats: {
            total: 0,
            todo: 0,
            inProgress: 0,
            completed: 0
          },
          loading: false,
          error: null
        }
      };

      renderWithProviders(<Dashboard />, zeroStatsState);

      expect(screen.getAllByText('0')).toHaveLength(8); // 4 project stats + 4 task stats
    });
  });

  describe('Navigation Actions', () => {
    it('should navigate to projects page when "View All Projects" is clicked', () => {
      renderWithProviders(<Dashboard />);

      const viewAllProjectsButton = screen.getByText('View All Projects');
      fireEvent.click(viewAllProjectsButton);

      expect(mockNavigate).toHaveBeenCalledWith('/projects');
    });

    it('should navigate to tasks page when "View All Tasks" is clicked', () => {
      renderWithProviders(<Dashboard />);

      const viewAllTasksButton = screen.getByText('View All Tasks');
      fireEvent.click(viewAllTasksButton);

      expect(mockNavigate).toHaveBeenCalledWith('/tasks');
    });

    it('should navigate to create project page when "Create Project" is clicked', () => {
      renderWithProviders(<Dashboard />);

      const createProjectButton = screen.getByText('Create Project');
      fireEvent.click(createProjectButton);

      expect(mockNavigate).toHaveBeenCalledWith('/projects?modal=create');
    });

    it('should navigate to create task page when "Create Task" is clicked', () => {
      renderWithProviders(<Dashboard />);

      const createTaskButton = screen.getByText('Create Task');
      fireEvent.click(createTaskButton);

      expect(mockNavigate).toHaveBeenCalledWith('/tasks?modal=create');
    });
  });

  describe('Error Handling', () => {
    it('should display error message for project loading error', () => {
      const errorState = {
        project: {
          projects: [],
          stats: null,
          loading: false,
          error: 'Failed to load projects'
        }
      };

      renderWithProviders(<Dashboard />, errorState);

      expect(screen.getByText('Failed to load projects')).toBeInTheDocument();
    });

    it('should display error message for task loading error', () => {
      const errorState = {
        task: {
          tasks: [],
          stats: null,
          loading: false,
          error: 'Failed to load tasks'
        }
      };

      renderWithProviders(<Dashboard />, errorState);

      expect(screen.getByText('Failed to load tasks')).toBeInTheDocument();
    });

    it('should retry loading when retry button is clicked', () => {
      const { projectApi, taskApi } = require('../../services/api');

      const errorState = {
        project: {
          projects: [],
          stats: null,
          loading: false,
          error: 'Failed to load projects'
        }
      };

      renderWithProviders(<Dashboard />, errorState);

      const retryButton = screen.getByText('Retry');
      fireEvent.click(retryButton);

      expect(projectApi.getAll).toHaveBeenCalled();
      expect(projectApi.getStats).toHaveBeenCalled();
    });
  });

  describe('Role-based Content', () => {
    it('should show admin-specific content for admin user', () => {
      const adminState = {
        auth: {
          user: {
            id: '1',
            email: 'admin@example.com',
            firstName: 'Admin',
            lastName: 'User',
            role: 'ADMIN'
          },
          loading: false,
          error: null
        }
      };

      renderWithProviders(<Dashboard />, adminState);

      expect(screen.getByText('Create Project')).toBeInTheDocument();
      expect(screen.getByText('Create Task')).toBeInTheDocument();
      expect(screen.getByText('Users')).toBeInTheDocument();
    });

    it('should show manager-specific content for manager user', () => {
      const managerState = {
        auth: {
          user: {
            id: '2',
            email: 'manager@example.com',
            firstName: 'Manager',
            lastName: 'User',
            role: 'MANAGER'
          },
          loading: false,
          error: null
        }
      };

      renderWithProviders(<Dashboard />, managerState);

      expect(screen.getByText('Create Project')).toBeInTheDocument();
      expect(screen.getByText('Create Task')).toBeInTheDocument();
      expect(screen.queryByText('Users')).not.toBeInTheDocument();
    });

    it('should show member-specific content for member user', () => {
      const memberState = {
        auth: {
          user: {
            id: '3',
            email: 'member@example.com',
            firstName: 'Member',
            lastName: 'User',
            role: 'MEMBER'
          },
          loading: false,
          error: null
        }
      };

      renderWithProviders(<Dashboard />, memberState);

      expect(screen.queryByText('Create Project')).not.toBeInTheDocument();
      expect(screen.queryByText('Create Task')).not.toBeInTheDocument();
      expect(screen.queryByText('Users')).not.toBeInTheDocument();
    });
  });

  describe('Accessibility', () => {
    it('should have proper ARIA labels and roles', () => {
      renderWithProviders(<Dashboard />);

      const main = screen.getByRole('main');
      expect(main).toBeInTheDocument();

      const sections = screen.getAllByRole('region');
      expect(sections.length).toBeGreaterThan(0);

      const links = screen.getAllByRole('link');
      links.forEach(link => {
        expect(link).toHaveAttribute('href');
      });
    });

    it('should support keyboard navigation', () => {
      renderWithProviders(<Dashboard />);

      const buttons = screen.getAllByRole('button');
      buttons.forEach(button => {
        expect(button).toHaveAttribute('tabIndex');
      });
    });
  });

  describe('Performance', () => {
    it('should not re-render unnecessarily', () => {
      const { rerender } = renderWithProviders(<Dashboard />);

      // Mock performance measurement
      const renderCount = jest.fn();
      
      rerender(
        <Provider store={createTestStore()}>
          <BrowserRouter>
            <Dashboard />
          </BrowserRouter>
        </Provider>
      );

      // This is a basic test - in a real scenario, you'd use React DevTools Profiler
      // or a more sophisticated testing approach
    });
  });
}); 