import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { format } from 'date-fns';
import {
  PlusIcon,
  PencilIcon,
  TrashIcon,
  EyeIcon,
  UserIcon,
  CalendarIcon,
  FlagIcon,
  ClockIcon,
  MagnifyingGlassIcon,
  FolderIcon,
  PaperClipIcon,
  XMarkIcon
} from '@heroicons/react/24/outline';
import { useAppDispatch, useAppSelector } from '../store/hooks.ts';
import { Task, Project, User, CreateTaskData, Attachment } from '../types/index.ts';
import {
  getTasksRequest,
  createTaskRequest,
  updateTaskRequest,
  deleteTaskRequest,
  clearError
} from '../store/slices/taskSlice.ts';
import { getProjectsRequest } from '../store/slices/projectSlice.ts';
import { getMembersRequest } from '../store/slices/userSlice.ts';
import { 
  canCreateTasks, 
  canEditTasks, 
  canDeleteTasks,
  canViewAllData 
} from '../utils/roleUtils.ts';

// Validation schema for task creation
const createTaskSchema = z.object({
  title: z.string().min(1, 'Task title is required').max(200, 'Title too long'),
  description: z.string().optional(),
  projectId: z.string().min(1, 'Project is required'),
  assigneeId: z.string().optional(),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']),
  status: z.enum(['TODO', 'IN_PROGRESS', 'ON_HOLD', 'COMPLETED']),
  dueDate: z.string().optional(),
  estimatedHours: z.number().min(0, 'Hours must be positive').optional(),
  storyPoints: z.number().min(0, 'Story points must be positive').optional(),
  billable: z.boolean(),
});

type CreateTaskForm = z.infer<typeof createTaskSchema>;

const Tasks: React.FC = () => {
  const dispatch = useAppDispatch();
  
  // Safe state selectors with fallbacks
  const authState = useAppSelector(state => state.auth);
  const projectsState = useAppSelector(state => state.projects);
  const tasksState = useAppSelector(state => state.tasks);
  const usersState = useAppSelector(state => state.user);
  const user = authState?.user;
  const projects = projectsState?.projects || [];
  const tasks = tasksState?.tasks || [];
  const loading = tasksState?.loading || false;
  const error = tasksState?.error || null;
  const members = usersState?.members || [];
  
  // State
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [deletingTaskId, setDeletingTaskId] = useState<string | null>(null);
  const [availableUsers, setAvailableUsers] = useState<User[]>([]);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [projectMembers, setProjectMembers] = useState<User[]>([]);
  const [filters, setFilters] = useState({
    status: '',
    priority: '',
    projectId: '',
    assigneeId: '',
    search: ''
  });
  const [wasLoading, setWasLoading] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [existingAttachments, setExistingAttachments] = useState<Attachment[]>([]);
  const [attachmentsToDelete, setAttachmentsToDelete] = useState<string[]>([]);

  // Form setup
  const {
    control,
    handleSubmit,
    formState: { errors },
    reset,
    watch,
    setValue
  } = useForm<CreateTaskForm>({
    resolver: zodResolver(createTaskSchema),
    defaultValues: {
      title: '',
      description: '',
      projectId: '',
      assigneeId: '',
      priority: 'MEDIUM',
      status: 'TODO',
      dueDate: '',
      estimatedHours: undefined,
      storyPoints: undefined,
      billable: true,
    }
  });

  const watchedProjectId = watch('projectId');

  // Load data - FIXED: Removed dispatch from dependencies
  useEffect(() => {
    dispatch(getTasksRequest(filters));
    dispatch(getProjectsRequest({}));  
    dispatch(getMembersRequest());
  }, [filters]); // Removed dispatch to prevent infinite loop

  // Load project members when project changes - FIXED: Use projects.length
  useEffect(() => {
    if (watchedProjectId && projects.length > 0) {
      loadProjectMembers(watchedProjectId);
    } else {
      setProjectMembers([]);
    }
  }, [watchedProjectId, projects.length]); // Use projects.length instead of projects array

  const loadTasks = () => {
    dispatch(getTasksRequest(filters));
  };

  const loadProjectMembers = async (projectId: string) => {
    try {
      const project = projects.find(p => p.id === projectId);
      if (project) {
        setProjectMembers(project.members.map(member => member.user));
      }
    } catch (error) {
      console.error('Failed to load project members:', error);
    }
  };

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []);
    setSelectedFiles(prev => [...prev, ...files]);
  };

  const removeFile = (index: number) => {
    setSelectedFiles(prev => prev.filter((_, i) => i !== index));
  };

  const removeExistingAttachment = (attachmentId: string) => {
    setAttachmentsToDelete(prev => [...prev, attachmentId]);
    setExistingAttachments(prev => prev.filter(att => att.id !== attachmentId));
  };

  const restoreExistingAttachment = (attachmentId: string) => {
    setAttachmentsToDelete(prev => prev.filter(id => id !== attachmentId));
    if (editingTask) {
      const attachment = editingTask.attachments.find(att => att.id === attachmentId);
      if (attachment) {
        setExistingAttachments(prev => [...prev, attachment]);
      }
    }
  };

  const onSubmit = async (data: CreateTaskForm) => {
    try {
      const taskData: CreateTaskData = {
        ...data,
        estimatedHours: data.estimatedHours || undefined,
        storyPoints: data.storyPoints || undefined,
      };

      dispatch(createTaskRequest(taskData));
      setShowCreateModal(false);
      reset();
      setSelectedFiles([]);
    } catch (error) {
      console.error('Failed to create task:', error);
    }
  };

  const handleEdit = (task: Task) => {
    setEditingTask(task);
    setValue('title', task.title);
    setValue('description', task.description || '');
    setValue('projectId', task.projectId);
    setValue('assigneeId', task.assigneeId || '');
    setValue('priority', task.priority);
    setValue('status', task.status);
    setValue('dueDate', task.dueDate ? task.dueDate.split('T')[0] : '');
    setValue('estimatedHours', task.estimatedHours || undefined);
    setValue('storyPoints', task.storyPoints || undefined);
    setValue('billable', task.billable ?? true);
    
    setExistingAttachments(task.attachments || []);
    setAttachmentsToDelete([]);
    setSelectedFiles([]);
    
    setShowEditModal(true);
  };

  const handleUpdate = async (data: CreateTaskForm) => {
    if (!editingTask) return;
    
    try {
      const updateData = {
        ...data,
        estimatedHours: data.estimatedHours || undefined,
        storyPoints: data.storyPoints || undefined,
        attachmentsToDelete: attachmentsToDelete,
      };

      dispatch(updateTaskRequest({ id: editingTask.id, data: updateData }));
      setShowEditModal(false);
      setEditingTask(null);
      reset();
      setSelectedFiles([]);
    } catch (error) {
      console.error('Failed to update task:', error);
    }
  };

  const handleDelete = async (taskId: string) => {
    setDeletingTaskId(taskId);
  };

  const confirmDelete = () => {
    if (deletingTaskId) {
      try {
        dispatch(deleteTaskRequest(deletingTaskId));
      } catch (error) {
        console.error('Failed to delete task:', error);
      }
    }
    setDeletingTaskId(null);
  };

  const cancelDelete = () => {
    setDeletingTaskId(null);
  };

  // Watch for success/error states
  useEffect(() => {
    if (loading) {
      setWasLoading(true);
    }
    
    if (!loading && wasLoading && !error) {
      if (showCreateModal) {
        setShowCreateModal(false);
        reset();
      }
      if (showEditModal) {
        setShowEditModal(false);
        setEditingTask(null);
        reset();
      }
      setWasLoading(false);
    }
    
    if (error && wasLoading) {
      setWasLoading(false);
    }
  }, [loading, error, wasLoading, showCreateModal, showEditModal, reset]);

  // Clear error on unmount
  useEffect(() => {
    return () => {
      dispatch(clearError());
    };
  }, []); // Removed dispatch dependency

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'TODO': return 'bg-gray-100 text-gray-800';
      case 'IN_PROGRESS': return 'bg-blue-100 text-blue-800';
      case 'ON_HOLD': return 'bg-yellow-100 text-yellow-800';
      case 'COMPLETED': return 'bg-green-100 text-green-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'URGENT': return 'bg-red-100 text-red-800';
      case 'HIGH': return 'bg-orange-100 text-orange-800';
      case 'MEDIUM': return 'bg-yellow-100 text-yellow-800';
      case 'LOW': return 'bg-green-100 text-green-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Tasks</h1>
          <p className="text-gray-600">
            {canViewAllData(user) 
              ? 'Manage and track all tasks' 
              : 'View and track your assigned tasks'
            }
          </p>
        </div>
        {canCreateTasks(user) && (
          <button
            onClick={() => setShowCreateModal(true)}
            className="btn btn-primary"
          >
            <PlusIcon className="h-4 w-4 mr-2" />
            Create Task
          </button>
        )}
      </div>

      {/* Error Display */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <p className="text-red-600">{error}</p>
            <button
              onClick={() => dispatch(clearError())}
              className="text-red-600 hover:text-red-800"
            >
              ×
            </button>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="card">
        <div className="card-body">
          <div className="grid grid-cols-1 md:grid-cols-6 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Search</label>
              <div className="relative">
                <MagnifyingGlassIcon className="h-4 w-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search tasks..."
                  value={filters.search}
                  onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                  className="form-input pl-10 w-full"
                />
              </div>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Project</label>
              <select
                value={filters.projectId}
                onChange={(e) => setFilters({ ...filters, projectId: e.target.value })}
                className="form-select w-full"
              >
                <option value="">All Projects</option>
                {projects.map(project => (
                  <option key={project.id} value={project.id}>{project.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
              <select
                value={filters.status}
                onChange={(e) => setFilters({ ...filters, status: e.target.value })}
                className="form-select w-full"
              >
                <option value="">All Status</option>
                <option value="TODO">To Do</option>
                <option value="IN_PROGRESS">In Progress</option>
                <option value="ON_HOLD">On Hold</option>
                <option value="COMPLETED">Completed</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Priority</label>
              <select
                value={filters.priority}
                onChange={(e) => setFilters({ ...filters, priority: e.target.value })}
                className="form-select w-full"
              >
                <option value="">All Priorities</option>
                <option value="LOW">Low</option>
                <option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option>
                <option value="URGENT">Urgent</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Assignee</label>
              <select
                value={filters.assigneeId}
                onChange={(e) => setFilters({ ...filters, assigneeId: e.target.value })}
                className="form-select w-full"
              >
                <option value="">All Assignees</option>
                {members.map(member => (
                  <option key={member.id} value={member.id}>
                    {member.firstName} {member.lastName}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-end">
              <button
                onClick={() => setFilters({
                  status: '',
                  priority: '',
                  projectId: '',
                  assigneeId: '',
                  search: ''
                })}
                className="btn btn-secondary w-full"
              >
                Clear Filters
              </button>
            </div>
          </div>
        </div>
      </div>
      
      {/* Tasks List */}
      <div className="card">
        <div className="card-body">
          {loading ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary-600 mx-auto"></div>
              <p className="text-gray-500 mt-2">Loading tasks...</p>
            </div>
          ) : tasks.length > 0 ? (
            <div className="space-y-4">
              {tasks.map((task) => (
                <div key={task.id} className="border border-gray-200 rounded-lg p-4 hover:border-gray-300 transition-colors">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center space-x-3 mb-2">
                        <h3 className="text-lg font-medium text-gray-900">{task.title}</h3>
                        <span className={`badge ${getStatusColor(task.status)}`}>
                          {task.status}
                        </span>
                        <span className={`badge ${getPriorityColor(task.priority)}`}>
                          {task.priority}
                        </span>
                        {task.billable && (
                          <span className="flex items-center text-green-600 text-sm">
                            <span className="w-2 h-2 bg-green-500 rounded-full mr-1"></span>
                            Billable
                          </span>
                        )}
                      </div>
                      
                      {task.description && (
                        <p className="text-gray-600 mb-3">{task.description}</p>
                      )}
                      
                      <div className="flex items-center space-x-6 text-sm text-gray-500">
                        <div className="flex items-center">
                          <FolderIcon className="h-4 w-4 mr-1" />
                          {task.project?.name || 'Unknown Project'}
                        </div>
                        
                        {task.assignee && (
                          <div className="flex items-center">
                            <UserIcon className="h-4 w-4 mr-1" />
                            Assigned to: {task.assignee.firstName} {task.assignee.lastName}
                          </div>
                        )}
                        
                        {task.creator && (
                          <div className="flex items-center">
                            <UserIcon className="h-4 w-4 mr-1" />
                            Created by: {task.creator.firstName} {task.creator.lastName}
                          </div>
                        )}
                        
                        {task.dueDate && (
                          <div className="flex items-center">
                            <CalendarIcon className="h-4 w-4 mr-1" />
                            {format(new Date(task.dueDate), 'MMM dd, yyyy')}
                          </div>
                        )}
                        
                        {task.estimatedHours && (
                          <div className="flex items-center">
                            <ClockIcon className="h-4 w-4 mr-1" />
                            {task.estimatedHours}h
                          </div>
                        )}
                        
                        {task.storyPoints && (
                          <div className="flex items-center">
                            <FlagIcon className="h-4 w-4 mr-1" />
                            {task.storyPoints} SP
                          </div>
                        )}
                      </div>
                    </div>
                    
                    <div className="flex items-center space-x-2 ml-4">
                      <Link
                        to={`/tasks/${task.id}`}
                        className="text-blue-600 hover:text-blue-800 p-1"
                        title="View details"
                      >
                        <EyeIcon className="h-4 w-4" />
                      </Link>
                      {canEditTasks(user) && (
                        <button
                          onClick={() => handleEdit(task)}
                          className="text-green-600 hover:text-green-800 p-1"
                          title="Edit task"
                        >
                          <PencilIcon className="h-4 w-4" />
                        </button>
                      )}
                      {canDeleteTasks(user) && (
                        <button
                          onClick={() => handleDelete(task.id)}
                          className="text-red-600 hover:text-red-800 p-1"
                          title="Delete task"
                        >
                          <TrashIcon className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <p className="text-gray-500">No tasks found</p>
              <button
                onClick={() => setShowCreateModal(true)}
                className="btn btn-primary mt-4"
              >
                Create your first task
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Create Task Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Create New Task</h3>
            
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Task Title *
                  </label>
                  <Controller
                    name="title"
                    control={control}
                    render={({ field }) => (
                      <input
                        {...field}
                        type="text"
                        className="form-input w-full"
                        placeholder="Enter task title"
                      />
                    )}
                  />
                  {errors.title && (
                    <p className="text-red-600 text-sm mt-1">{errors.title.message}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Project *
                  </label>
                  <Controller
                    name="projectId"
                    control={control}
                    render={({ field }) => (
                      <select
                        {...field}
                        className="form-select w-full"
                      >
                        <option value="">Select Project</option>
                        {projects.map(project => (
                          <option key={project.id} value={project.id}>{project.name}</option>
                        ))}
                      </select>
                    )}
                  />
                  {errors.projectId && (
                    <p className="text-red-600 text-sm mt-1">{errors.projectId.message}</p>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Description
                </label>
                <Controller
                  name="description"
                  control={control}
                  render={({ field }) => (
                    <textarea
                      {...field}
                      rows={3}
                      className="form-textarea w-full"
                      placeholder="Describe the task"
                    />
                  )}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Priority
                  </label>
                  <Controller
                    name="priority"
                    control={control}
                    render={({ field }) => (
                      <select {...field} className="form-select w-full">
                        <option value="LOW">Low</option>
                        <option value="MEDIUM">Medium</option>
                        <option value="HIGH">High</option>
                        <option value="URGENT">Urgent</option>
                      </select>
                    )}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Status
                  </label>
                  <Controller
                    name="status"
                    control={control}
                    render={({ field }) => (
                      <select {...field} className="form-select w-full">
                        <option value="TODO">To Do</option>
                        <option value="IN_PROGRESS">In Progress</option>
                        <option value="ON_HOLD">On Hold</option>
                        <option value="COMPLETED">Completed</option>
                      </select>
                    )}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Assignee
                  </label>
                  <Controller
                    name="assigneeId"
                    control={control}
                    render={({ field }) => (
                      <select {...field} className="form-select w-full">
                        <option value="">Unassigned</option>
                        {projectMembers.map(member => (
                          <option key={member.id} value={member.id}>
                            {member.firstName} {member.lastName}
                          </option>
                        ))}
                      </select>
                    )}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Due Date
                  </label>
                  <Controller
                    name="dueDate"
                    control={control}
                    render={({ field }) => (
                      <input
                        {...field}
                        type="date"
                        className="form-input w-full"
                      />
                    )}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Estimated Hours
                  </label>
                  <Controller
                    name="estimatedHours"
                    control={control}
                    render={({ field }) => (
                      <input
                        {...field}
                        type="number"
                        min="0"
                        step="0.5"
                        className="form-input w-full"
                        placeholder="0"
                        onChange={(e) => field.onChange(e.target.value ? parseFloat(e.target.value) : undefined)}
                      />
                    )}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Story Points
                  </label>
                  <Controller
                    name="storyPoints"
                    control={control}
                    render={({ field }) => (
                      <input
                        {...field}
                        type="number"
                        min="0"
                        step="0.5"
                        className="form-input w-full"
                        placeholder="0"
                        onChange={(e) => field.onChange(e.target.value ? parseFloat(e.target.value) : undefined)}
                      />
                    )}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Billable
                  </label>
                  <Controller
                    name="billable"
                    control={control}
                    render={({ field: { value, onChange, ...field } }) => (
                      <div className="flex items-center">
                        <input
                          {...field}
                          type="checkbox"
                          checked={value}
                          onChange={(e) => onChange(e.target.checked)}
                          className="form-checkbox h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                        />
                        <label className="ml-2 text-sm text-gray-700">
                          Mark as billable
                        </label>
                      </div>
                    )}
                  />
                </div>
              </div>

              <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200">
                <button
                  type="button"
                  onClick={() => {
                    setShowCreateModal(false);
                    reset();
                  }}
                  className="btn btn-secondary"
                >
                  Cancel
                </button>
                <button type="submit" disabled={loading} className="btn btn-primary">
                  {loading ? 'Creating...' : 'Create Task'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Task Modal */}
      {showEditModal && editingTask && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Edit Task</h3>
            
            <form onSubmit={handleSubmit(handleUpdate)} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Task Title *
                  </label>
                  <Controller
                    name="title"
                    control={control}
                    render={({ field }) => (
                      <input
                        {...field}
                        type="text"
                        className="form-input w-full"
                        placeholder="Enter task title"
                      />
                    )}
                  />
                  {errors.title && (
                    <p className="text-red-600 text-sm mt-1">{errors.title.message}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Project *
                  </label>
                  <Controller
                    name="projectId"
                    control={control}
                    render={({ field }) => (
                      <select
                        {...field}
                        className="form-select w-full"
                      >
                        <option value="">Select Project</option>
                        {projects.map(project => (
                          <option key={project.id} value={project.id}>{project.name}</option>
                        ))}
                      </select>
                    )}
                  />
                  {errors.projectId && (
                    <p className="text-red-600 text-sm mt-1">{errors.projectId.message}</p>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Description
                </label>
                <Controller
                  name="description"
                  control={control}
                  render={({ field }) => (
                    <textarea
                      {...field}
                      rows={3}
                      className="form-textarea w-full"
                      placeholder="Enter task description"
                    />
                  )}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Assignee
                  </label>
                  <Controller
                    name="assigneeId"
                    control={control}
                    render={({ field }) => (
                      <select
                        {...field}
                        className="form-select w-full"
                      >
                        <option value="">Unassigned</option>
                        {availableUsers.map(user => (
                          <option key={user.id} value={user.id}>
                            {user.firstName} {user.lastName}
                          </option>
                        ))}
                      </select>
                    )}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Status
                  </label>
                  <Controller
                    name="status"
                    control={control}
                    render={({ field }) => (
                      <select
                        {...field}
                        className="form-select w-full"
                      >
                        <option value="TODO">To Do</option>
                        <option value="IN_PROGRESS">In Progress</option>
                        <option value="ON_HOLD">On Hold</option>
                        <option value="COMPLETED">Completed</option>
                      </select>
                    )}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Priority
                  </label>
                  <Controller
                    name="priority"
                    control={control}
                    render={({ field }) => (
                      <select
                        {...field}
                        className="form-select w-full"
                      >
                        <option value="LOW">Low</option>
                        <option value="MEDIUM">Medium</option>
                        <option value="HIGH">High</option>
                        <option value="URGENT">Urgent</option>
                      </select>
                    )}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Due Date
                  </label>
                  <Controller
                    name="dueDate"
                    control={control}
                    render={({ field }) => (
                      <input
                        {...field}
                        type="date"
                        className="form-input w-full"
                      />
                    )}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Estimated Hours
                  </label>
                  <Controller
                    name="estimatedHours"
                    control={control}
                    render={({ field }) => (
                      <input
                        {...field}
                        type="number"
                        min="0"
                        step="0.5"
                        className="form-input w-full"
                        placeholder="0"
                        onChange={(e) => field.onChange(e.target.value ? parseFloat(e.target.value) : undefined)}
                      />
                    )}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Story Points
                  </label>
                  <Controller
                    name="storyPoints"
                    control={control}
                    render={({ field }) => (
                      <input
                        {...field}
                        type="number"
                        min="0"
                        step="0.5"
                        className="form-input w-full"
                        placeholder="0"
                        onChange={(e) => field.onChange(e.target.value ? parseFloat(e.target.value) : undefined)}
                      />
                    )}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Billable
                  </label>
                  <Controller
                    name="billable"
                    control={control}
                    render={({ field: { value, onChange, ...field } }) => (
                      <div className="flex items-center">
                        <input
                          {...field}
                          type="checkbox"
                          checked={value}
                          onChange={(e) => onChange(e.target.checked)}
                          className="form-checkbox h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                        />
                        <label className="ml-2 text-sm text-gray-700">
                          Mark as billable
                        </label>
                      </div>
                    )}
                  />
                </div>
              </div>

              <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200">
                <button
                  type="button"
                  onClick={() => {
                    setShowEditModal(false);
                    setEditingTask(null);
                    reset();
                  }}
                  className="btn btn-secondary"
                >
                  Cancel
                </button>
                <button type="submit" disabled={loading} className="btn btn-primary">
                  {loading ? 'Updating...' : 'Update Task'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deletingTaskId && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Delete Task</h3>
            <p className="text-gray-600 mb-6">
              Are you sure you want to delete this task? This action cannot be undone.
            </p>
            <div className="flex justify-end space-x-3">
              <button
                onClick={cancelDelete}
                className="btn btn-secondary"
              >
                Cancel
              </button>
              <button
                onClick={confirmDelete}
                className="btn btn-danger"
              >
                Delete Task
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Tasks; 