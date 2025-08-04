import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import Analytics from '../../pages/Analytics';
import { createMockUser } from '../../setupTests';

// Mock the store
const createMockStore = (initialState = {}) => {
  return configureStore({
    reducer: {
      analytics: (state = initialState.analytics || { 
        projectStats: null, 
        userLeaderboard: null, 
        overallStats: null, 
        timeTrackingTrends: null,
        billableStats: null,
        loading: false, 
        error: null 
      }, action: any) => state,
      auth: (state = initialState.auth || { user: null }, action: any) => state,
    },
    preloadedState: initialState,
  });
};

const renderWithProviders = (component: React.ReactElement, initialState = {}) => {
  const store = createMockStore(initialState);
  return render(
    <Provider store={store}>
      <BrowserRouter>
        {component}
      </BrowserRouter>
    </Provider>
  );
};

// Mock Redux actions
const mockDispatch = jest.fn();
jest.mock('react-redux', () => ({
  ...jest.requireActual('react-redux'),
  useDispatch: () => mockDispatch,
}));

// Mock Recharts components
jest.mock('recharts', () => ({
  LineChart: ({ children }: any) => <div data-testid="line-chart">{children}</div>,
  BarChart: ({ children }: any) => <div data-testid="bar-chart">{children}</div>,
  PieChart: ({ children }: any) => <div data-testid="pie-chart">{children}</div>,
  AreaChart: ({ children }: any) => <div data-testid="area-chart">{children}</div>,
  Line: () => <div data-testid="line" />,
  Bar: () => <div data-testid="bar" />,
  Pie: () => <div data-testid="pie" />,
  Area: () => <div data-testid="area" />,
  XAxis: () => <div data-testid="x-axis" />,
  YAxis: () => <div data-testid="y-axis" />,
  CartesianGrid: () => <div data-testid="cartesian-grid" />,
  Tooltip: () => <div data-testid="tooltip" />,
  Legend: () => <div data-testid="legend" />,
  ResponsiveContainer: ({ children }: any) => <div data-testid="responsive-container">{children}</div>,
}));

describe('Analytics Page', () => {
  const mockUser = createMockUser({ role: 'ADMIN' });
  const mockProjectStats = {
    projectId: 'project-1',
    projectName: 'Test Project',
    totalTasks: 10,
    completedTasks: 6,
    pendingTasks: 3,
    inProgressTasks: 1,
    completionRate: 60,
  };

  const mockUserLeaderboard = [
    { userId: 'user-1', userName: 'John Doe', totalHours: 40, completedTasks: 5 },
    { userId: 'user-2', userName: 'Jane Smith', totalHours: 35, completedTasks: 4 },
  ];

  const mockOverallStats = {
    totalProjects: 5,
    totalTasks: 25,
    totalHours: 120,
    averageCompletionRate: 75,
  };

  const mockTimeTrackingTrends = [
    { date: '2024-01-01', hours: 8 },
    { date: '2024-01-02', hours: 6 },
    { date: '2024-01-03', hours: 10 },
  ];

  const mockBillableStats = {
    billableHours: 80,
    nonBillableHours: 40,
    billablePercentage: 66.67,
  };

  const initialState = {
    auth: { user: mockUser },
    analytics: {
      projectStats: mockProjectStats,
      userLeaderboard: mockUserLeaderboard,
      overallStats: mockOverallStats,
      timeTrackingTrends: mockTimeTrackingTrends,
      billableStats: mockBillableStats,
      loading: false,
      error: null,
    },
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should render analytics dashboard', () => {
    renderWithProviders(<Analytics />, initialState);
    
    expect(screen.getByText(/Analytics Dashboard/i)).toBeInTheDocument();
  });

  it('should display project statistics', () => {
    renderWithProviders(<Analytics />, initialState);
    
    expect(screen.getByText(/Project Statistics/i)).toBeInTheDocument();
    expect(screen.getByText('Test Project')).toBeInTheDocument();
    expect(screen.getByText('10')).toBeInTheDocument(); // Total tasks
    expect(screen.getByText('6')).toBeInTheDocument(); // Completed tasks
    expect(screen.getByText('60%')).toBeInTheDocument(); // Completion rate
  });

  it('should display user leaderboard', () => {
    renderWithProviders(<Analytics />, initialState);
    
    expect(screen.getByText(/User Leaderboard/i)).toBeInTheDocument();
    expect(screen.getByText('John Doe')).toBeInTheDocument();
    expect(screen.getByText('Jane Smith')).toBeInTheDocument();
    expect(screen.getByText('40h')).toBeInTheDocument();
    expect(screen.getByText('35h')).toBeInTheDocument();
  });

  it('should display overall statistics', () => {
    renderWithProviders(<Analytics />, initialState);
    
    expect(screen.getByText(/Overall Statistics/i)).toBeInTheDocument();
    expect(screen.getByText('5')).toBeInTheDocument(); // Total projects
    expect(screen.getByText('25')).toBeInTheDocument(); // Total tasks
    expect(screen.getByText('120h')).toBeInTheDocument(); // Total hours
    expect(screen.getByText('75%')).toBeInTheDocument(); // Average completion rate
  });

  it('should display time tracking trends', () => {
    renderWithProviders(<Analytics />, initialState);
    
    expect(screen.getByText(/Time Tracking Trends/i)).toBeInTheDocument();
    expect(screen.getByTestId('line-chart')).toBeInTheDocument();
  });

  it('should display billable vs non-billable statistics', () => {
    renderWithProviders(<Analytics />, initialState);
    
    expect(screen.getByText(/Billable vs Non-Billable/i)).toBeInTheDocument();
    expect(screen.getByText('80h')).toBeInTheDocument(); // Billable hours
    expect(screen.getByText('40h')).toBeInTheDocument(); // Non-billable hours
    expect(screen.getByText('66.67%')).toBeInTheDocument(); // Billable percentage
  });

  it('should handle loading state', () => {
    const loadingState = {
      ...initialState,
      analytics: { ...initialState.analytics, loading: true }
    };
    
    renderWithProviders(<Analytics />, loadingState);
    
    expect(screen.getByText(/Loading analytics/i)).toBeInTheDocument();
  });

  it('should handle error state', () => {
    const errorState = {
      ...initialState,
      analytics: { ...initialState.analytics, error: 'Failed to load analytics' }
    };
    
    renderWithProviders(<Analytics />, errorState);
    
    expect(screen.getByText(/Failed to load analytics/i)).toBeInTheDocument();
  });

  it('should handle empty data gracefully', () => {
    const emptyState = {
      ...initialState,
      analytics: {
        projectStats: null,
        userLeaderboard: [],
        overallStats: null,
        timeTrackingTrends: [],
        billableStats: null,
        loading: false,
        error: null,
      }
    };
    
    renderWithProviders(<Analytics />, emptyState);
    
    expect(screen.getByText(/No data available/i)).toBeInTheDocument();
  });

  it('should show project selector for admin users', () => {
    renderWithProviders(<Analytics />, initialState);
    
    expect(screen.getByText(/Select Project/i)).toBeInTheDocument();
  });

  it('should not show project selector for non-admin users', () => {
    const memberUser = createMockUser({ role: 'MEMBER' });
    const memberState = {
      ...initialState,
      auth: { user: memberUser }
    };
    
    renderWithProviders(<Analytics />, memberState);
    
    expect(screen.queryByText(/Select Project/i)).not.toBeInTheDocument();
  });

  it('should handle project selection', async () => {
    renderWithProviders(<Analytics />, initialState);
    
    const projectSelect = screen.getByText(/Select Project/i);
    fireEvent.click(projectSelect);
    
    await waitFor(() => {
      expect(mockDispatch).toHaveBeenCalled();
    });
  });

  it('should display charts correctly', () => {
    renderWithProviders(<Analytics />, initialState);
    
    expect(screen.getByTestId('line-chart')).toBeInTheDocument();
    expect(screen.getByTestId('bar-chart')).toBeInTheDocument();
    expect(screen.getByTestId('pie-chart')).toBeInTheDocument();
    expect(screen.getByTestId('area-chart')).toBeInTheDocument();
  });

  it('should format numbers correctly', () => {
    renderWithProviders(<Analytics />, initialState);
    
    // Check for properly formatted numbers
    expect(screen.getByText('120h')).toBeInTheDocument(); // Hours with 'h' suffix
    expect(screen.getByText('75%')).toBeInTheDocument(); // Percentage with '%' suffix
  });

  it('should handle large numbers', () => {
    const largeDataState = {
      ...initialState,
      analytics: {
        ...initialState.analytics,
        overallStats: {
          ...mockOverallStats,
          totalHours: 9999,
          totalTasks: 9999,
        }
      }
    };
    
    renderWithProviders(<Analytics />, largeDataState);
    
    expect(screen.getByText('9999h')).toBeInTheDocument();
    expect(screen.getByText('9999')).toBeInTheDocument();
  });

  it('should handle zero values', () => {
    const zeroDataState = {
      ...initialState,
      analytics: {
        ...initialState.analytics,
        overallStats: {
          ...mockOverallStats,
          totalHours: 0,
          totalTasks: 0,
          averageCompletionRate: 0,
        }
      }
    };
    
    renderWithProviders(<Analytics />, zeroDataState);
    
    expect(screen.getByText('0h')).toBeInTheDocument();
    expect(screen.getByText('0')).toBeInTheDocument();
    expect(screen.getByText('0%')).toBeInTheDocument();
  });

  it('should refresh data when refresh button is clicked', async () => {
    renderWithProviders(<Analytics />, initialState);
    
    const refreshButton = screen.getByRole('button', { name: /Refresh/i });
    fireEvent.click(refreshButton);
    
    await waitFor(() => {
      expect(mockDispatch).toHaveBeenCalled();
    });
  });

  it('should export data when export button is clicked', async () => {
    renderWithProviders(<Analytics />, initialState);
    
    const exportButton = screen.getByRole('button', { name: /Export/i });
    fireEvent.click(exportButton);
    
    await waitFor(() => {
      expect(mockDispatch).toHaveBeenCalled();
    });
  });

  it('should handle date range selection', async () => {
    renderWithProviders(<Analytics />, initialState);
    
    const dateRangeSelect = screen.getByText(/Last 7 Days/i);
    fireEvent.click(dateRangeSelect);
    
    await waitFor(() => {
      expect(mockDispatch).toHaveBeenCalled();
    });
  });

  it('should display responsive charts', () => {
    renderWithProviders(<Analytics />, initialState);
    
    expect(screen.getAllByTestId('responsive-container')).toHaveLength(4);
  });

  it('should show tooltips on chart interaction', () => {
    renderWithProviders(<Analytics />, initialState);
    
    expect(screen.getAllByTestId('tooltip')).toHaveLength(4);
  });

  it('should show legends for charts', () => {
    renderWithProviders(<Analytics />, initialState);
    
    expect(screen.getAllByTestId('legend')).toHaveLength(4);
  });
}); 