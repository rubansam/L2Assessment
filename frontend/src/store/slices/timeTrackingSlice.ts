import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { TimeEntry, CreateTimeEntryData, UpdateTimeEntryData, TimeTrackingStats, TimeTrackingAnalytics, TimeEntryFilters } from '../../types';

interface TimeTrackingState {
  timeEntries: TimeEntry[];
  stats: TimeTrackingStats | null;
  analytics: TimeTrackingAnalytics | null;
  loading: boolean;
  error: string | null;
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  } | null;
  filters: TimeEntryFilters;
}

const initialState: TimeTrackingState = {
  timeEntries: [],
  stats: null,
  analytics: null,
  loading: false,
  error: null,
  pagination: null,
  filters: {
    page: 1,
    limit: 20
  }
};

const timeTrackingSlice = createSlice({
  name: 'timeTracking',
  initialState,
  reducers: {
    // Get time entries
    getTimeEntriesRequest: (state, action: PayloadAction<TimeEntryFilters>) => {
      state.loading = true;
      state.error = null;
      state.filters = { ...state.filters, ...action.payload };
    },
    getTimeEntriesSuccess: (state, action: PayloadAction<{
      timeEntries: TimeEntry[];
      pagination: {
        page: number;
        limit: number;
        total: number;
        pages: number;
      };
    }>) => {
      state.loading = false;
      state.timeEntries = action.payload.timeEntries;
      state.pagination = action.payload.pagination;
      state.error = null;
    },
    getTimeEntriesFailure: (state, action: PayloadAction<string>) => {
      state.loading = false;
      state.error = action.payload;
    },

    // Get time tracking summary
    getTimeTrackingSummaryRequest: (state, action: PayloadAction<{
      startDate?: string;
      endDate?: string;
      projectId?: string;
    }>) => {
      state.loading = true;
      state.error = null;
    },
    getTimeTrackingSummarySuccess: (state, action: PayloadAction<TimeTrackingStats>) => {
      state.loading = false;
      state.stats = action.payload;
      state.error = null;
    },
    getTimeTrackingSummaryFailure: (state, action: PayloadAction<string>) => {
      state.loading = false;
      state.error = action.payload;
    },

    // Create time entry
    createTimeEntryRequest: (state, action: PayloadAction<CreateTimeEntryData>) => {
      state.loading = true;
      state.error = null;
    },
    createTimeEntrySuccess: (state, action: PayloadAction<TimeEntry>) => {
      state.loading = false;
      state.timeEntries.unshift(action.payload);
      state.error = null;
    },
    createTimeEntryFailure: (state, action: PayloadAction<string>) => {
      state.loading = false;
      state.error = action.payload;
    },

    // Create bulk time entries
    createBulkTimeEntriesRequest: (state, action: PayloadAction<{ entries: CreateTimeEntryData[] }>) => {
      state.loading = true;
      state.error = null;
    },
    createBulkTimeEntriesSuccess: (state, action: PayloadAction<TimeEntry[]>) => {
      state.loading = false;
      state.timeEntries.unshift(...action.payload);
      state.error = null;
    },
    createBulkTimeEntriesFailure: (state, action: PayloadAction<string>) => {
      state.loading = false;
      state.error = action.payload;
    },

    // Update time entry
    updateTimeEntryRequest: (state, action: PayloadAction<{ id: string; data: UpdateTimeEntryData }>) => {
      state.loading = true;
      state.error = null;
    },
    updateTimeEntrySuccess: (state, action: PayloadAction<TimeEntry>) => {
      state.loading = false;
      const index = state.timeEntries.findIndex(entry => entry.id === action.payload.id);
      if (index !== -1) {
        state.timeEntries[index] = action.payload;
      }
      state.error = null;
    },
    updateTimeEntryFailure: (state, action: PayloadAction<string>) => {
      state.loading = false;
      state.error = action.payload;
    },

    // Delete time entry
    deleteTimeEntryRequest: (state, action: PayloadAction<string>) => {
      state.loading = true;
      state.error = null;
    },
    deleteTimeEntrySuccess: (state, action: PayloadAction<string>) => {
      state.loading = false;
      state.timeEntries = state.timeEntries.filter(entry => entry.id !== action.payload);
      state.error = null;
    },
    deleteTimeEntryFailure: (state, action: PayloadAction<string>) => {
      state.loading = false;
      state.error = action.payload;
    },

    // Get project analytics
    getProjectAnalyticsRequest: (state, action: PayloadAction<{
      projectId: string;
      startDate?: string;
      endDate?: string;
    }>) => {
      state.loading = true;
      state.error = null;
    },
    getProjectAnalyticsSuccess: (state, action: PayloadAction<TimeTrackingAnalytics>) => {
      state.loading = false;
      state.analytics = action.payload;
      state.error = null;
    },
    getProjectAnalyticsFailure: (state, action: PayloadAction<string>) => {
      state.loading = false;
      state.error = action.payload;
    },

    // Clear error
    clearError: (state) => {
      state.error = null;
    },

    // Reset state
    resetTimeTracking: (state) => {
      state.timeEntries = [];
      state.stats = null;
      state.analytics = null;
      state.pagination = null;
      state.filters = { page: 1, limit: 20 };
    }
  },
});

export const {
  getTimeEntriesRequest,
  getTimeEntriesSuccess,
  getTimeEntriesFailure,
  getTimeTrackingSummaryRequest,
  getTimeTrackingSummarySuccess,
  getTimeTrackingSummaryFailure,
  createTimeEntryRequest,
  createTimeEntrySuccess,
  createTimeEntryFailure,
  createBulkTimeEntriesRequest,
  createBulkTimeEntriesSuccess,
  createBulkTimeEntriesFailure,
  updateTimeEntryRequest,
  updateTimeEntrySuccess,
  updateTimeEntryFailure,
  deleteTimeEntryRequest,
  deleteTimeEntrySuccess,
  deleteTimeEntryFailure,
  getProjectAnalyticsRequest,
  getProjectAnalyticsSuccess,
  getProjectAnalyticsFailure,
  clearError,
  resetTimeTracking,
} = timeTrackingSlice.actions;

export default timeTrackingSlice.reducer; 