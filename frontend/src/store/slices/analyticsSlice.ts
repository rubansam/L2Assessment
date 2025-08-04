import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import {
  OverallAnalytics,
  ProjectAnalytics,
  UserAnalytics,
  UserLeaderboardEntry,
  ProjectProgress,
  UserPerformance,
  TimeTrackingTrend,
  BillableAnalytics
} from '../../services/analyticsApi.ts';

interface AnalyticsState {
  // Overall analytics
  overallAnalytics: OverallAnalytics | null;
  overallLoading: boolean;
  overallError: string | null;

  // Project analytics
  projectAnalytics: Record<string, ProjectAnalytics>;
  projectLoading: Record<string, boolean>;
  projectError: Record<string, string | null>;

  // User analytics
  userAnalytics: Record<string, UserAnalytics>;
  userLoading: Record<string, boolean>;
  userError: Record<string, string | null>;

  // Leaderboard
  leaderboard: UserLeaderboardEntry[];
  leaderboardLoading: boolean;
  leaderboardError: string | null;

  // Project progress (for real-time updates)
  projectProgress: Record<string, ProjectProgress>;
  progressLoading: Record<string, boolean>;

  // User performance
  userPerformance: Record<string, UserPerformance>;
  performanceLoading: Record<string, boolean>;

  // Trends
  trends: TimeTrackingTrend[];
  trendsLoading: boolean;
  trendsError: string | null;

  // Billable analytics
  billableAnalytics: BillableAnalytics | null;
  billableLoading: boolean;
  billableError: string | null;
}

const initialState: AnalyticsState = {
  overallAnalytics: null,
  overallLoading: false,
  overallError: null,

  projectAnalytics: {},
  projectLoading: {},
  projectError: {},

  userAnalytics: {},
  userLoading: {},
  userError: {},

  leaderboard: [],
  leaderboardLoading: false,
  leaderboardError: null,

  projectProgress: {},
  progressLoading: {},

  userPerformance: {},
  performanceLoading: {},

  trends: [],
  trendsLoading: false,
  trendsError: null,

  billableAnalytics: null,
  billableLoading: false,
  billableError: null,
};

const analyticsSlice = createSlice({
  name: 'analytics',
  initialState,
  reducers: {
    // Overall analytics
    getOverallAnalyticsRequest: (state) => {
      state.overallLoading = true;
      state.overallError = null;
    },
    getOverallAnalyticsSuccess: (state, action: PayloadAction<OverallAnalytics>) => {
      state.overallAnalytics = action.payload;
      state.overallLoading = false;
    },
    getOverallAnalyticsFailure: (state, action: PayloadAction<string>) => {
      state.overallError = action.payload;
      state.overallLoading = false;
    },

    // Project analytics
    getProjectAnalyticsRequest: (state, action: PayloadAction<string>) => {
      const projectId = action.payload;
      state.projectLoading[projectId] = true;
      state.projectError[projectId] = null;
    },
    getProjectAnalyticsSuccess: (state, action: PayloadAction<ProjectAnalytics>) => {
      const projectId = action.payload.projectId;
      state.projectAnalytics[projectId] = action.payload;
      state.projectLoading[projectId] = false;
    },
    getProjectAnalyticsFailure: (state, action: PayloadAction<{ projectId: string; error: string }>) => {
      const { projectId, error } = action.payload;
      state.projectError[projectId] = error;
      state.projectLoading[projectId] = false;
    },

    // User analytics
    getUserAnalyticsRequest: (state, action: PayloadAction<string>) => {
      const userId = action.payload;
      state.userLoading[userId] = true;
      state.userError[userId] = null;
    },
    getUserAnalyticsSuccess: (state, action: PayloadAction<UserAnalytics>) => {
      const userId = action.payload.userId;
      state.userAnalytics[userId] = action.payload;
      state.userLoading[userId] = false;
    },
    getUserAnalyticsFailure: (state, action: PayloadAction<{ userId: string; error: string }>) => {
      const { userId, error } = action.payload;
      state.userError[userId] = error;
      state.userLoading[userId] = false;
    },

    // Leaderboard
    getLeaderboardRequest: (state) => {
      state.leaderboardLoading = true;
      state.leaderboardError = null;
    },
    getLeaderboardSuccess: (state, action: PayloadAction<UserLeaderboardEntry[]>) => {
      state.leaderboard = action.payload;
      state.leaderboardLoading = false;
    },
    getLeaderboardFailure: (state, action: PayloadAction<string>) => {
      state.leaderboardError = action.payload;
      state.leaderboardLoading = false;
    },

    // Project progress (real-time updates)
    getProjectProgressRequest: (state, action: PayloadAction<string>) => {
      const projectId = action.payload;
      state.progressLoading[projectId] = true;
    },
    getProjectProgressSuccess: (state, action: PayloadAction<ProjectProgress>) => {
      const projectId = action.payload.projectId;
      state.projectProgress[projectId] = action.payload;
      state.progressLoading[projectId] = false;
    },
    getProjectProgressFailure: (state, action: PayloadAction<{ projectId: string; error: string }>) => {
      const { projectId } = action.payload;
      state.progressLoading[projectId] = false;
    },

    // User performance
    getUserPerformanceRequest: (state, action: PayloadAction<string>) => {
      const userId = action.payload;
      state.performanceLoading[userId] = true;
    },
    getUserPerformanceSuccess: (state, action: PayloadAction<UserPerformance>) => {
      const userId = action.payload.userId;
      state.userPerformance[userId] = action.payload;
      state.performanceLoading[userId] = false;
    },
    getUserPerformanceFailure: (state, action: PayloadAction<{ userId: string; error: string }>) => {
      const { userId } = action.payload;
      state.performanceLoading[userId] = false;
    },

    // Trends
    getTrendsRequest: (state, action: PayloadAction<'week' | 'month' | 'quarter'>) => {
      state.trendsLoading = true;
      state.trendsError = null;
    },
    getTrendsSuccess: (state, action: PayloadAction<TimeTrackingTrend[]>) => {
      state.trends = action.payload;
      state.trendsLoading = false;
    },
    getTrendsFailure: (state, action: PayloadAction<string>) => {
      state.trendsError = action.payload;
      state.trendsLoading = false;
    },

    // Billable analytics
    getBillableAnalyticsRequest: (state) => {
      state.billableLoading = true;
      state.billableError = null;
    },
    getBillableAnalyticsSuccess: (state, action: PayloadAction<BillableAnalytics>) => {
      state.billableAnalytics = action.payload;
      state.billableLoading = false;
    },
    getBillableAnalyticsFailure: (state, action: PayloadAction<string>) => {
      state.billableError = action.payload;
      state.billableLoading = false;
    },

    // Clear errors
    clearAnalyticsError: (state) => {
      state.overallError = null;
      state.leaderboardError = null;
      state.trendsError = null;
      state.billableError = null;
    },

    // Reset analytics
    resetAnalytics: (state) => {
      return initialState;
    },
  },
});

export const {
  getOverallAnalyticsRequest,
  getOverallAnalyticsSuccess,
  getOverallAnalyticsFailure,
  getProjectAnalyticsRequest,
  getProjectAnalyticsSuccess,
  getProjectAnalyticsFailure,
  getUserAnalyticsRequest,
  getUserAnalyticsSuccess,
  getUserAnalyticsFailure,
  getLeaderboardRequest,
  getLeaderboardSuccess,
  getLeaderboardFailure,
  getProjectProgressRequest,
  getProjectProgressSuccess,
  getProjectProgressFailure,
  getUserPerformanceRequest,
  getUserPerformanceSuccess,
  getUserPerformanceFailure,
  getTrendsRequest,
  getTrendsSuccess,
  getTrendsFailure,
  getBillableAnalyticsRequest,
  getBillableAnalyticsSuccess,
  getBillableAnalyticsFailure,
  clearAnalyticsError,
  resetAnalytics,
} = analyticsSlice.actions;

export default analyticsSlice.reducer; 