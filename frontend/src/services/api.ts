import axios, { AxiosInstance, AxiosResponse } from 'axios';
import {
  User,
  Project,
  Task,
  TimeEntry,
  Notification,
  ApiResponse,
  LoginCredentials,
  RegisterData,
  CreateProjectData,
  UpdateProjectData,
  CreateTaskData,
  UpdateTaskData,
  CreateTimeEntryData,
  UpdateTimeEntryData,
  UserStats,
  TimeTrackingSummary,
  UpdateProfileData,
  ChangePasswordData,
  CustomRole,
  CreateRoleData,
  UpdateRoleData
} from '../types';

// Create axios instance
const api: AxiosInstance = axios.create({
  baseURL: process.env.REACT_APP_API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  // withCredentials: true,
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle auth errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    // Only redirect to login for 401 errors on non-auth endpoints
    if (error.response?.status === 401 && !error.config?.url?.includes('/auth/')) {
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Auth API
export const authApi = {
  login: (credentials: LoginCredentials): Promise<AxiosResponse<ApiResponse<{ user: User; token: string }>>> =>
    api.post('/auth/login', credentials),

  register: (data: RegisterData): Promise<AxiosResponse<ApiResponse<{ user: User; token: string }>>> =>
    api.post('/auth/register', data),

  refreshToken: (): Promise<AxiosResponse<ApiResponse<{ token: string }>>> =>
    api.post('/auth/refresh'),
};

// Profile API
export const profileApi = {
  getProfile: (): Promise<AxiosResponse<ApiResponse<{ user: User }>>> =>
    api.get('/users/me'),

  updateProfile: (data: UpdateProfileData): Promise<AxiosResponse<ApiResponse<{ user: User }>>> =>
    api.put('/users/me', data),

  changePassword: (data: ChangePasswordData): Promise<AxiosResponse<ApiResponse<{ user: User }>>> =>
    api.put('/users/me/password', data),

  getUserStats: (): Promise<AxiosResponse<ApiResponse<{ stats: UserStats }>>> =>
    api.get('/users/me/stats'),
};

// Notifications API
export const notificationsApi = {
  getAll: (params?: { read?: boolean; type?: string; limit?: number }): Promise<AxiosResponse<ApiResponse<{ notifications: Notification[]; unreadCount: number }>>> =>
    api.get('/notifications', { params }),

  markAsRead: (id: string): Promise<AxiosResponse<ApiResponse<{ notification: Notification }>>> =>
    api.put(`/notifications/${id}/read`),

  markAllAsRead: (): Promise<AxiosResponse<ApiResponse>> =>
    api.put('/notifications/read-all'),

  delete: (id: string): Promise<AxiosResponse<ApiResponse>> =>
    api.delete(`/notifications/${id}`),

  deleteRead: (): Promise<AxiosResponse<ApiResponse>> =>
    api.delete('/notifications/read'),

  clearAll: (): Promise<AxiosResponse<ApiResponse>> =>
    api.delete('/notifications'),
};

// Projects API
export const projectsApi = {
  getAll: (params?: { status?: string; search?: string }): Promise<AxiosResponse<ApiResponse<{ projects: Project[] }>>> =>
    api.get('/projects', { params }),

  getById: (id: string): Promise<AxiosResponse<ApiResponse<{ project: Project }>>> =>
    api.get(`/projects/${id}`),

  create: (data: CreateProjectData): Promise<AxiosResponse<ApiResponse<{ project: Project }>>> =>
    api.post('/projects', data),

  update: (id: string, data: UpdateProjectData): Promise<AxiosResponse<ApiResponse<{ project: Project }>>> =>
    api.put(`/projects/${id}`, data),

  delete: (id: string): Promise<AxiosResponse<ApiResponse>> =>
    api.delete(`/projects/${id}`),

  addMember: (id: string, data: { userId: string; role: string }): Promise<AxiosResponse<ApiResponse<{ member: any }>>> =>
    api.post(`/projects/${id}/members`, data),

  removeMember: (id: string, userId: string): Promise<AxiosResponse<ApiResponse>> =>
    api.delete(`/projects/${id}/members/${userId}`),
};

// Tasks API
export const tasksApi = {
  getAll: (params?: { projectId?: string; status?: string; priority?: string; assigneeId?: string; search?: string }): Promise<AxiosResponse<ApiResponse<{ tasks: Task[] }>>> =>
    api.get('/tasks', { params }),

  getById: (id: string): Promise<AxiosResponse<ApiResponse<{ task: Task }>>> =>
    api.get(`/tasks/${id}`),

  create: (data: CreateTaskData): Promise<AxiosResponse<ApiResponse<{ task: Task }>>> =>
    api.post('/tasks', data),

  update: (id: string, data: UpdateTaskData): Promise<AxiosResponse<ApiResponse<{ task: Task }>>> =>
    api.put(`/tasks/${id}`, data),

  delete: (id: string): Promise<AxiosResponse<ApiResponse>> =>
    api.delete(`/tasks/${id}`),

  addComment: (id: string, data: { content: string }): Promise<AxiosResponse<ApiResponse<{ comment: any }>>> =>
    api.post(`/tasks/${id}/comments`, data),
};

// Time Entries API
export const timeEntriesApi = {
  getAll: (params?: { taskId?: string; projectId?: string; startDate?: string; endDate?: string }): Promise<AxiosResponse<ApiResponse<{ timeEntries: TimeEntry[]; totalHours: number }>>> =>
    api.get('/time-entries', { params }),

  getById: (id: string): Promise<AxiosResponse<ApiResponse<{ timeEntry: TimeEntry }>>> =>
    api.get(`/time-entries/${id}`),

  create: (data: CreateTimeEntryData): Promise<AxiosResponse<ApiResponse<{ timeEntry: TimeEntry }>>> =>
    api.post('/time-entries', data),

  update: (id: string, data: UpdateTimeEntryData): Promise<AxiosResponse<ApiResponse<{ timeEntry: TimeEntry }>>> =>
    api.put(`/time-entries/${id}`, data),

  delete: (id: string): Promise<AxiosResponse<ApiResponse>> =>
    api.delete(`/time-entries/${id}`),

  getSummary: (params?: { projectId?: string; startDate?: string; endDate?: string }): Promise<AxiosResponse<ApiResponse<{ summary: TimeTrackingSummary }>>> =>
    api.get('/time-entries/summary', { params }),
};

// Users API
export const usersApi = {
  getAll: (params?: any) => api.get('/users', { params }),
  getProfile: () => api.get('/users/me'),
  updateProfile: (data: any) => api.put('/users/me', data),
  getStats: () => api.get('/users/me/stats'),
  getUserProjects: (params?: any) => api.get('/users/me/projects', { params }),
  getUserTasks: (params?: any) => api.get('/users/me/tasks', { params }),
  
  // Member management (Admin only)
  getMembers: (params?: any) => api.get('/users/members', { params }),
  getMember: (id: string) => api.get(`/users/members/${id}`),
  createMember: (data: any) => api.post('/users/members', data),
  updateMember: (id: string, data: any) => api.put(`/users/members/${id}`, data),
  deleteMember: (id: string) => api.delete(`/users/members/${id}`)
};

// Roles API (Admin only)
export const rolesApi = {
  getAll: (): Promise<AxiosResponse<ApiResponse<{ roles: CustomRole[] }>>> =>
    api.get('/roles'),

  getById: (id: string): Promise<AxiosResponse<ApiResponse<{ role: CustomRole }>>> =>
    api.get(`/roles/${id}`),

  create: (data: CreateRoleData): Promise<AxiosResponse<ApiResponse<{ role: CustomRole }>>> =>
    api.post('/roles', data),

  update: (id: string, data: UpdateRoleData): Promise<AxiosResponse<ApiResponse<{ role: CustomRole }>>> =>
    api.put(`/roles/${id}`, data),

  delete: (id: string): Promise<AxiosResponse<ApiResponse>> =>
    api.delete(`/roles/${id}`),
};

export default api; 