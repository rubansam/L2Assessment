export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  avatar?: string;
  role: 'ADMIN' | 'MANAGER' | 'MEMBER';
  createdAt: string;
  updatedAt: string;
}

export interface Project {
  id: string;
  name: string;
  description?: string;
  status: 'ACTIVE' | 'COMPLETED' | 'ON_HOLD' | 'CANCELLED';
  startDate: string;
  endDate?: string;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  creator: User;
  members: ProjectMember[];
  tasks: Task[];
  milestones: Milestone[];
  _count: {
    tasks: number;
    milestones: number;
  };
}

export interface ProjectMember {
  id: string;
  role: 'OWNER' | 'MANAGER' | 'MEMBER' | 'VIEWER';
  joinedAt: string;
  userId: string;
  projectId: string;
  user: User;
}

export interface Task {
  id: string;
  title: string;
  description?: string;
  status: 'TODO' | 'IN_PROGRESS' | 'ON_HOLD' | 'COMPLETED';
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
  dueDate?: string;
  estimatedHours?: number;
  storyPoints?: number;
  onHoldReason?: string;
  billable?: boolean; // Add billable field
  createdAt: string;
  updatedAt: string;
  projectId: string;
  assigneeId?: string;
  createdById: string;
  project: {
    id: string;
    name: string;
  };
  assignee?: User;
  creator: User;
  comments: Comment[];
  timeEntries: TimeEntry[];
  worklog: WorklogEntry[];
  attachments: Attachment[];
  _count: {
    comments: number;
    timeEntries: number;
    worklog: number;
    attachments: number;
  };
}

export interface WorklogEntry {
  id: string;
  description: string;
  hours: number;
  date: string;
  createdAt: string;
  updatedAt: string;
  taskId: string;
  userId: string;
  user: User;
}

export interface Comment {
  id: string;
  content: string;
  createdAt: string;
  updatedAt: string;
  taskId: string;
  userId: string;
  user: User;
}

export interface TimeEntry {
  id: string;
  description: string;
  hours: number;
  date: string;
  startTime?: string;
  endTime?: string;
  billable: boolean;
  category: 'DEVELOPMENT' | 'TESTING' | 'DESIGN' | 'MEETING' | 'DOCUMENTATION' | 'OTHER';
  createdAt: string;
  updatedAt: string;
  taskId: string;
  projectId: string;
  userId: string;
  task?: {
    id: string;
    title: string;
    estimatedHours?: number;
    status: string;
  };
  project?: {
    id: string;
    name: string;
  };
  user?: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
  };
  estimation?: number;
  variance?: number;
  variancePercentage?: number;
}

export interface Attachment {
  id: string;
  filename: string;
  originalName: string;
  mimeType: string;
  size: number;
  path: string;
  createdAt: string;
}

export interface Milestone {
  id: string;
  title: string;
  description?: string;
  dueDate: string;
  completed: boolean;
  completedAt?: string;
  createdAt: string;
  updatedAt: string;
  projectId: string;
}

export interface Notification {
  id: string;
  title: string;
  message: string;
  type: 'TASK_ASSIGNED' | 'TASK_UPDATED' | 'COMMENT_ADDED' | 'PROJECT_UPDATED' | 'MILESTONE_DUE';
  read: boolean;
  createdAt: string;
  userId: string;
}

export interface ApiResponse<T = any> {
  success: boolean;
  message?: string;
  data?: T;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterData {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  role?: 'ADMIN' | 'MANAGER' | 'MEMBER';
}

export interface CreateProjectData {
  name: string;
  description?: string;
  startDate: string;
  endDate?: string;
  members?: Array<{
    userId: string;
    role: 'OWNER' | 'MANAGER' | 'MEMBER' | 'VIEWER';
  }>;
}

export interface UpdateProjectData {
  name?: string;
  description?: string;
  status?: 'ACTIVE' | 'COMPLETED' | 'ON_HOLD' | 'CANCELLED';
  startDate?: string;
  endDate?: string;
}

export interface AddProjectMemberData {
  userId: string;
  role: 'OWNER' | 'MANAGER' | 'MEMBER' | 'VIEWER';
}

export interface RemoveProjectMemberData {
  userId: string;
}

export interface CreateTaskData {
  title: string;
  description?: string;
  status?: 'TODO' | 'IN_PROGRESS' | 'ON_HOLD' | 'COMPLETED';
  priority?: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
  dueDate?: string;
  estimatedHours?: number;
  storyPoints?: number;
  assigneeId?: string;
  projectId: string;
  billable?: boolean; // Add billable field
}

export interface UpdateTaskData {
  title?: string;
  description?: string;
  status?: 'TODO' | 'IN_PROGRESS' | 'ON_HOLD' | 'COMPLETED';
  priority?: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
  dueDate?: string;
  estimatedHours?: number;
  storyPoints?: number;
  onHoldReason?: string;
  assigneeId?: string;
  billable?: boolean; // Add billable field
}

export interface CreateTimeEntryData {
  taskId: string;
  projectId: string;
  description: string;
  hours: number;
  date: string;
  startTime?: string;
  endTime?: string;
  billable?: boolean;
  category?: 'DEVELOPMENT' | 'TESTING' | 'DESIGN' | 'MEETING' | 'DOCUMENTATION' | 'OTHER';
}

export interface UpdateTimeEntryData {
  description?: string;
  hours?: number;
  date?: string;
  startTime?: string;
  endTime?: string;
  billable?: boolean;
  category?: 'DEVELOPMENT' | 'TESTING' | 'DESIGN' | 'MEETING' | 'DOCUMENTATION' | 'OTHER';
}

export interface BulkTimeEntryData {
  entries: Array<{
    taskId: string;
    description: string;
    hours: number;
    date: string;
    category?: 'DEVELOPMENT' | 'TESTING' | 'DESIGN' | 'MEETING' | 'DOCUMENTATION' | 'OTHER';
  }>;
}

export interface TimeTrackingSummary {
  projectId: string;
  projectName: string;
  totalHours: number;
  entryCount: number;
}

export interface TimeTrackingStats {
  summary: TimeTrackingSummary[];
  totalHours: number;
  totalEntries: number;
}

export interface TimeTrackingAnalytics {
  totalHours: number;
  hoursByUser: Array<{
    userId: string;
    userName: string;
    userEmail?: string;
    totalHours: number;
    entryCount: number;
  }>;
  hoursByTask: Array<{
    taskId: string;
    taskTitle: string;
    estimatedHours: number;
    actualHours: number;
    variance: number;
    variancePercentage: number;
  }>;
  hoursByCategory: Array<{
    category: string;
    totalHours: number;
  }>;
  estimationVsActual: Array<{
    taskId: string;
    taskTitle: string;
    estimatedHours: number;
    actualHours: number;
    variance: number;
    variancePercentage: number;
    status: string;
  }>;
}

export interface TimeEntryFilters {
  page?: number;
  limit?: number;
  projectId?: string;
  taskId?: string;
  startDate?: string;
  endDate?: string;
  category?: string;
  billable?: boolean;
}

export interface UserStats {
  totalProjects: number;
  activeProjects: number;
  totalTasks: number;
  completedTasks: number;
  totalHours: number;
  hoursByMonth: Record<string, number>;
}

export interface UpdateProfileData {
  firstName?: string;
  lastName?: string;
  avatar?: string;
}

export interface ChangePasswordData {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

export interface CustomRole {
  id: string;
  name: string;
  description: string;
  permissions: string[];
  color: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateRoleData {
  name: string;
  description: string;
  permissions: string[];
  color?: string;
}

export interface UpdateRoleData {
  name?: string;
  description?: string;
  permissions?: string[];
  color?: string;
} 