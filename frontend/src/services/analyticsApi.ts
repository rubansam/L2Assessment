import api  from './api.ts';
import { AxiosResponse } from 'axios';
import { ApiResponse } from '../types';

// Analytics API types
export interface ProjectAnalytics {
  projectId: string;
  totalTasks: number;
  completedTasks: number;
  inProgressTasks: number;
  pendingTasks: number;
  progress: number;
  totalHours: number;
  estimatedHours: number;
  variance: number;
  timeEntries: Array<{
    id: string;
    description: string;
    hours: number;
    date: string;
    billable: boolean;
    user: { firstName: string; lastName: string };
    task: { title: string; status: string };
  }>;
  tasksByMonth: Record<string, number>;
  tasksByStatus: Record<string, number>;
  tasksByPriority: Record<string, number>;
}

export interface UserAnalytics {
  userId: string;
  totalHours: number;
  totalTasks: number;
  completedTasks: number;
  completionRate: number;
  timeEntries: Array<{
    id: string;
    description: string;
    hours: number;
    date: string;
    billable: boolean;
    project: { name: string };
    task: { title: string; status: string };
  }>;
  hoursByMonth: Record<string, number>;
  hoursByProject: Array<{ projectId: string; _sum: { hours: number } }>;
  hoursByTask: Array<{ taskId: string; _sum: { hours: number } }>;
}

export interface UserLeaderboardEntry {
  userId: string;
  user: {
    firstName: string;
    lastName: string;
    email: string;
    role: string;
  };
  totalHours: number;
  totalEntries: number;
  completedTasks: number;
  averageHoursPerEntry: number;
  rank: number;
}

export interface OverallAnalytics {
  totalProjects: number;
  activeProjects: number;
  totalTasks: number;
  completedTasks: number;
  totalHours: number;
  totalUsers: number;
  overallProgress: number;
  projectsByStatus: Record<string, number>;
  tasksByStatus: Record<string, number>;
  hoursByMonth: Record<string, number>;
}

export interface ProjectProgress {
  projectId: string;
  totalTasks: number;
  completedTasks: number;
  inProgressTasks: number;
  pendingTasks: number;
  progress: number;
  totalHours: number;
  estimatedHours: number;
  variance: number;
}

export interface UserPerformance {
  userId: string;
  totalHours: number;
  totalTasks: number;
  completedTasks: number;
  completionRate: number;
  hoursByMonth: Record<string, number>;
  recentTimeEntries: Array<{
    id: string;
    description: string;
    hours: number;
    date: string;
    billable: boolean;
    project: { name: string };
    task: { title: string; status: string };
  }>;
}

export interface TimeTrackingTrend {
  date: string;
  totalHours: number;
  entryCount: number;
}

export interface BillableAnalytics {
  billableHours: number;
  nonBillableHours: number;
  billableTasks: number;
  nonBillableTasks: number;
  totalHours: number;
  billablePercentage: number;
}

// Analytics API
export const analyticsApi = {
  // Overall analytics (Admin only)
  getOverall: (): Promise<AxiosResponse<ApiResponse<{ analytics: OverallAnalytics }>>> =>
    api.get('/analytics/overall'),

  // Project analytics
  getProjectAnalytics: (projectId: string): Promise<AxiosResponse<ApiResponse<{ analytics: ProjectAnalytics }>>> =>
    api.get(`/analytics/project/${projectId}`),

  // User analytics
  getUserAnalytics: (userId: string): Promise<AxiosResponse<ApiResponse<{ analytics: UserAnalytics }>>> =>
    api.get(`/analytics/user/${userId}`),

  // Current user analytics
  getMyAnalytics: (): Promise<AxiosResponse<ApiResponse<{ analytics: UserAnalytics }>>> =>
    api.get('/analytics/user/me'),

  // User leaderboard (Admin only)
  getLeaderboard: (): Promise<AxiosResponse<ApiResponse<{ leaderboard: UserLeaderboardEntry[] }>>> =>
    api.get('/analytics/leaderboard'),

  // Project progress for real-time updates
  getProjectProgress: (projectId: string): Promise<AxiosResponse<ApiResponse<{ progress: ProjectProgress }>>> =>
    api.get(`/analytics/project/${projectId}/progress`),

  // User performance metrics
  getUserPerformance: (userId: string): Promise<AxiosResponse<ApiResponse<{ performance: UserPerformance }>>> =>
    api.get(`/analytics/user/${userId}/performance`),

  // Time tracking trends (Admin only)
  getTrends: (period?: 'week' | 'month' | 'quarter'): Promise<AxiosResponse<ApiResponse<{ trends: TimeTrackingTrend[] }>>> =>
    api.get('/analytics/trends', { params: { period } }),

  // Billable vs non-billable analytics (Admin only)
  getBillableAnalytics: (): Promise<AxiosResponse<ApiResponse<{ billableAnalytics: BillableAnalytics }>>> =>
    api.get('/analytics/billable'),

  // Cache management (Admin only)
  clearCache: (type?: 'project' | 'user', id?: string): Promise<AxiosResponse<ApiResponse>> =>
    api.post('/analytics/cache/clear', { type, id }),
}; 