import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { Task, CreateTaskData, UpdateTaskData } from '../../types';

interface TaskState {
  tasks: Task[];
  currentTask: Task | null;
  loading: boolean;
  error: string | null;
}

const initialState: TaskState = {
  tasks: [],
  currentTask: null,
  loading: false,
  error: null,
};

const taskSlice = createSlice({
  name: 'tasks',
  initialState,
  reducers: {
    // Get Tasks
    getTasksRequest: (state, action: PayloadAction<{ 
      status?: string; 
      priority?: string; 
      projectId?: string; 
      assigneeId?: string; 
      search?: string 
    }>) => {
      state.loading = true;
      state.error = null;
    },
    getTasksSuccess: (state, action: PayloadAction<Task[]>) => {
      state.loading = false;
      state.tasks = action.payload;
      state.error = null;
    },
    getTasksFailure: (state, action: PayloadAction<string>) => {
      state.loading = false;
      state.error = action.payload;
    },

    // Get Task
    getTaskRequest: (state, action: PayloadAction<string>) => {
      state.loading = true;
      state.error = null;
    },
    getTaskSuccess: (state, action: PayloadAction<Task>) => {
      state.loading = false;
      state.currentTask = action.payload;
      state.error = null;
    },
    getTaskFailure: (state, action: PayloadAction<string>) => {
      state.loading = false;
      state.error = action.payload;
    },

    // Create Task
    createTaskRequest: (state, action: PayloadAction<CreateTaskData>) => {
      state.loading = true;
      state.error = null;
    },
    createTaskSuccess: (state, action: PayloadAction<Task>) => {
      state.loading = false;
      state.tasks.unshift(action.payload);
      state.error = null;
    },
    createTaskFailure: (state, action: PayloadAction<string>) => {
      state.loading = false;
      state.error = action.payload;
    },

    // Update Task
    updateTaskRequest: (state, action: PayloadAction<{ id: string; data: UpdateTaskData }>) => {
      state.loading = true;
      state.error = null;
    },
    updateTaskSuccess: (state, action: PayloadAction<Task>) => {
      state.loading = false;
      const index = state.tasks.findIndex(t => t.id === action.payload.id);
      if (index !== -1) {
        state.tasks[index] = action.payload;
      }
      if (state.currentTask?.id === action.payload.id) {
        state.currentTask = action.payload;
      }
      state.error = null;
    },
    updateTaskFailure: (state, action: PayloadAction<string>) => {
      state.loading = false;
      state.error = action.payload;
    },

    // Delete Task
    deleteTaskRequest: (state, action: PayloadAction<string>) => {
      state.loading = true;
      state.error = null;
    },
    deleteTaskSuccess: (state, action: PayloadAction<string>) => {
      state.loading = false;
      state.tasks = state.tasks.filter(t => t.id !== action.payload);
      if (state.currentTask?.id === action.payload) {
        state.currentTask = null;
      }
      state.error = null;
    },
    deleteTaskFailure: (state, action: PayloadAction<string>) => {
      state.loading = false;
      state.error = action.payload;
    },

    clearError: (state) => {
      state.error = null;
    },
  },
});

export const {
  getTasksRequest,
  getTasksSuccess,
  getTasksFailure,
  getTaskRequest,
  getTaskSuccess,
  getTaskFailure,
  createTaskRequest,
  createTaskSuccess,
  createTaskFailure,
  updateTaskRequest,
  updateTaskSuccess,
  updateTaskFailure,
  deleteTaskRequest,
  deleteTaskSuccess,
  deleteTaskFailure,
  clearError,
} = taskSlice.actions;

export default taskSlice.reducer; 