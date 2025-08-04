import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { Project, Task } from '../../types';

interface DashboardStats {
  totalActiveProjects: number;
  totalTasks: number;
  completedTasks: number;
  pendingTasks: number;
  tasksByStatus: {
    TODO: number;
    IN_PROGRESS: number;
    ON_HOLD: number;
    COMPLETED: number;
  };
}

interface DashboardState {
  stats: DashboardStats | null;
  activeProjects: Project[];
  recentTasks: Task[];
  tasksByStatus: {
    TODO: Task[];
    IN_PROGRESS: Task[];
    ON_HOLD: Task[];
    COMPLETED: Task[];
  };
  loading: boolean;
  error: string | null;
}

const initialState: DashboardState = {
  stats: null,
  activeProjects: [],
  recentTasks: [],
  tasksByStatus: {
    TODO: [],
    IN_PROGRESS: [],
    ON_HOLD: [],
    COMPLETED: []
  },
  loading: false,
  error: null,
};

const dashboardSlice = createSlice({
  name: 'dashboard',
  initialState,
  reducers: {
    getDashboardDataRequest: (state) => {
      state.loading = true;
      state.error = null;
    },
    getDashboardDataSuccess: (state, action: PayloadAction<{
      stats: DashboardStats;
      activeProjects: Project[];
      recentTasks: Task[];
      tasksByStatus: {
        TODO: Task[];
        IN_PROGRESS: Task[];
        ON_HOLD: Task[];
        COMPLETED: Task[];
      };
    }>) => {
      state.loading = false;
      state.stats = action.payload.stats;
      state.activeProjects = action.payload.activeProjects;
      state.recentTasks = action.payload.recentTasks;
      state.tasksByStatus = action.payload.tasksByStatus;
      state.error = null;
    },
    getDashboardDataFailure: (state, action: PayloadAction<string>) => {
      state.loading = false;
      state.error = action.payload;
    },
    clearError: (state) => {
      state.error = null;
    },
  },
});

export const {
  getDashboardDataRequest,
  getDashboardDataSuccess,
  getDashboardDataFailure,
  clearError,
} = dashboardSlice.actions;

export default dashboardSlice.reducer; 