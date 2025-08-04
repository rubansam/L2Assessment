import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { format, parseISO, startOfWeek, endOfWeek, eachDayOfInterval } from 'date-fns';
import {
  PlusIcon,
  PencilIcon,
  TrashIcon,
  EyeIcon,
  UserIcon,
  CalendarIcon,
  ClockIcon,
  ExclamationTriangleIcon,
  FunnelIcon,
  MagnifyingGlassIcon,
  ChartBarIcon,
  CurrencyDollarIcon,
  XMarkIcon,
  DocumentTextIcon,
  UserGroupIcon,
  CheckCircleIcon,
} from '@heroicons/react/24/outline';
import { useAppDispatch, useAppSelector } from '../store/hooks.ts';
import {
  getTimeEntriesRequest,
  getTimeTrackingSummaryRequest,
  createTimeEntryRequest,
  updateTimeEntryRequest,
  deleteTimeEntryRequest,
  getProjectAnalyticsRequest,
  clearError,
} from '../store/slices/timeTrackingSlice.ts';
import { getProjectsRequest } from '../store/slices/projectSlice.ts';
import { getTasksRequest } from '../store/slices/taskSlice.ts';
import { TimeEntry, CreateTimeEntryData, UpdateTimeEntryData } from '../types/index.ts';
import { 
  canCreateTimeEntries, 
  canViewTimeTracking,
  canViewAllData 
} from '../utils/roleUtils.ts';

// Validation schemas
const timeEntrySchema = z.object({
  taskId: z.string().min(1, 'Task is required'),
  projectId: z.string().min(1, 'Project is required'),
  description: z.string().min(1, 'Description is required'),
  hours: z.coerce.number().positive('Hours must be positive').max(24, 'Hours cannot exceed 24'),
  date: z.string().min(1, 'Date is required'),
  startTime: z.string().optional(),
  endTime: z.string().optional(),
  billable: z.boolean().default(true),
  category: z.enum(['DEVELOPMENT', 'TESTING', 'DESIGN', 'MEETING', 'DOCUMENTATION', 'OTHER']).default('DEVELOPMENT'),
});

type TimeEntryForm = z.infer<typeof timeEntrySchema>;

const TimeTracking: React.FC = () => {
  const dispatch = useAppDispatch();
  const { user } = useAppSelector(state => state.auth);
  const { timeEntries, stats, analytics, loading, error, pagination } = useAppSelector(state => state.timeTracking);
  const { projects } = useAppSelector(state => state.projects);
  const { tasks } = useAppSelector(state => state.tasks);

  // Local state
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingEntry, setEditingEntry] = useState<TimeEntry | null>(null);
  const [deletingEntryId, setDeletingEntryId] = useState<string | null>(null);
  const [selectedProject, setSelectedProject] = useState<string>('');
  const [filters, setFilters] = useState({
    startDate: format(new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), 'yyyy-MM-dd'),
    endDate: format(new Date(), 'yyyy-MM-dd'),
    category: '',
    billable: '',
  });

  const {
    control,
    handleSubmit,
    formState: { errors },
    watch,
    reset,
    setValue,
  } = useForm<TimeEntryForm>({
    resolver: zodResolver(timeEntrySchema),
    defaultValues: {
      taskId: '',
      projectId: '',
      description: '',
      hours: 0,
      date: format(new Date(), 'yyyy-MM-dd'),
      startTime: '',
      endTime: '',
      billable: true,
      category: 'DEVELOPMENT',
    },
  });

  const watchedProjectId = watch('projectId');

  // Load data on component mount
  useEffect(() => {
    dispatch(getProjectsRequest());
    dispatch(getTimeEntriesRequest({ page: 1, limit: 20 }));
    dispatch(getTimeTrackingSummaryRequest({}));
  }, [dispatch]);

  // Load tasks when project changes
  useEffect(() => {
    if (watchedProjectId) {
      dispatch(getTasksRequest({ projectId: watchedProjectId }));
    }
  }, [watchedProjectId, dispatch]);

  // Load analytics when project is selected
  useEffect(() => {
    if (selectedProject) {
      dispatch(getProjectAnalyticsRequest({ projectId: selectedProject }));
    }
  }, [selectedProject, dispatch]);

  // Clear error on unmount
  useEffect(() => {
    return () => {
      dispatch(clearError());
    };
  }, [dispatch]);

  const loadTasks = async (projectId: string) => {
    if (projectId) {
      dispatch(getTasksRequest({ projectId }));
    }
  };

  // Refresh function to reload data
  const refreshData = () => {
    dispatch(getTimeEntriesRequest({ page: 1, limit: 20 }));
    dispatch(getTimeTrackingSummaryRequest({}));
  };

  const onSubmit = async (data: TimeEntryForm) => {
    try {
      // Convert hours to number to ensure it's not sent as string
      const timeEntryData = {
        ...data,
        hours: Number(data.hours)
      };
      
      if (editingEntry) {
        // Update existing entry
        await dispatch(updateTimeEntryRequest({ id: editingEntry.id, data: timeEntryData }));
        setEditingEntry(null);
        // Force refresh after update
        refreshData();
      } else {
        // Create new entry
        await dispatch(createTimeEntryRequest(timeEntryData));
      }
      
      // Close modal and reset form
      setShowCreateModal(false);
      reset();
      
    } catch (error) {
      console.error('Time entry operation failed:', error);
    }
  };

  const handleDelete = async (entryId: string) => {
    try {
      await dispatch(deleteTimeEntryRequest(entryId));
      setDeletingEntryId(null);
      dispatch(getTimeEntriesRequest({ page: 1, limit: 20 }));
      dispatch(getTimeTrackingSummaryRequest({}));
    } catch (error) {
      console.error('Delete failed:', error);
    }
  };

  const handleEdit = (entry: TimeEntry) => {
    setEditingEntry(entry);
    setValue('taskId', entry.taskId);
    setValue('projectId', entry.projectId);
    setValue('description', entry.description);
    setValue('hours', entry.hours);
    setValue('date', format(new Date(entry.date), 'yyyy-MM-dd'));
    setValue('startTime', entry.startTime || '');
    setValue('endTime', entry.endTime || '');
    setValue('billable', entry.billable);
    setValue('category', entry.category);
    setShowCreateModal(true);
  };

  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'DEVELOPMENT': return 'bg-blue-100 text-blue-800';
      case 'TESTING': return 'bg-green-100 text-green-800';
      case 'DESIGN': return 'bg-purple-100 text-purple-800';
      case 'MEETING': return 'bg-yellow-100 text-yellow-800';
      case 'DOCUMENTATION': return 'bg-gray-100 text-gray-800';
      case 'OTHER': return 'bg-orange-100 text-orange-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getVarianceColor = (variance: number) => {
    if (variance > 0) return 'text-green-600';
    if (variance < 0) return 'text-red-600';
    return 'text-gray-600';
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Time Tracking</h1>
          <p className="text-gray-600">
            {canViewAllData(user) 
              ? 'Track all time entries and compare with estimates' 
              : 'Track your time and compare with estimates'
            }
          </p>
        </div>
        <div className="flex space-x-3">
          <button
            onClick={refreshData}
            className="btn btn-secondary"
            disabled={loading}
          >
            <ClockIcon className="h-4 w-4 mr-2" />
            Refresh
          </button>
          {canCreateTimeEntries(user) && (
            <button
              onClick={() => setShowCreateModal(true)}
              className="btn btn-primary"
            >
              <PlusIcon className="h-4 w-4 mr-2" />
              Add Time Entry
            </button>
          )}
        </div>
      </div>

      {/* Error Toast */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <ExclamationTriangleIcon className="h-5 w-5 text-red-600 mr-2" />
              <p className="text-red-800 font-medium">{error}</p>
            </div>
            <button
              onClick={() => dispatch(clearError())}
              className="text-red-600 hover:text-red-800"
            >
              <XMarkIcon className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Stats Cards */}
      {stats && (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <div className="card">
            <div className="card-body">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <ClockIcon className="h-6 w-6 text-primary-600" />
                </div>
                <div className="ml-5 w-0 flex-1">
                  <dl>
                    <dt className="text-sm font-medium text-gray-500 truncate">Total Hours</dt>
                    <dd className="text-lg font-medium text-gray-900">{stats.totalHours}h</dd>
                  </dl>
                </div>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-body">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <DocumentTextIcon className="h-6 w-6 text-primary-600" />
                </div>
                <div className="ml-5 w-0 flex-1">
                  <dl>
                    <dt className="text-sm font-medium text-gray-500 truncate">Total Entries</dt>
                    <dd className="text-lg font-medium text-gray-900">{stats.totalEntries}</dd>
                  </dl>
                </div>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-body">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <UserGroupIcon className="h-6 w-6 text-primary-600" />
                </div>
                <div className="ml-5 w-0 flex-1">
                  <dl>
                    <dt className="text-sm font-medium text-gray-500 truncate">Active Projects</dt>
                    <dd className="text-lg font-medium text-gray-900">{stats.summary.length}</dd>
                  </dl>
                </div>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-body">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <CheckCircleIcon className="h-6 w-6 text-green-600" />
                </div>
                <div className="ml-5 w-0 flex-1">
                  <dl>
                    <dt className="text-sm font-medium text-gray-500 truncate">Avg Hours/Day</dt>
                    <dd className="text-lg font-medium text-gray-900">
                      {stats.totalEntries > 0 ? (stats.totalHours / stats.totalEntries).toFixed(1) : 0}h
                    </dd>
                  </dl>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Time Entries List */}
        <div className="lg:col-span-2">
          <div className="card">
            <div className="card-header">
              <h3 className="text-lg font-medium text-gray-900">Recent Time Entries</h3>
            </div>
            <div className="card-body">
              {loading ? (
                <div className="text-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600 mx-auto"></div>
                  <p className="text-gray-500 mt-2">Loading time entries...</p>
                </div>
              ) : timeEntries.length > 0 ? (
                <div className="space-y-4">
                  {timeEntries.map((entry) => (
                    <div key={entry.id} className="border border-gray-200 rounded-lg p-4">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center space-x-2 mb-2">
                            <h4 className="font-medium text-gray-900">{entry.description}</h4>
                            <span className={`badge ${getCategoryColor(entry.category)}`}>
                              {entry.category}
                            </span>
                            {entry.billable && (
                              <span className="badge bg-green-100 text-green-800">Billable</span>
                            )}
                          </div>
                          <p className="text-sm text-gray-600 mb-2">
                            {entry.task?.title} • {entry.project?.name}
                          </p>
                          <div className="flex items-center space-x-4 text-sm text-gray-500">
                            <span>{format(new Date(entry.date), 'MMM dd, yyyy')}</span>
                            <span>{entry.hours}h</span>
                            {entry.estimation && (
                              <span className={getVarianceColor(entry.variance || 0)}>
                                Est: {entry.estimation}h ({entry.variance && entry.variance > 0 ? '+' : ''}{entry.variance?.toFixed(1)}h)
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center space-x-2">
                          <button
                            onClick={() => handleEdit(entry)}
                            className="text-gray-400 hover:text-gray-600"
                          >
                            <PencilIcon className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => setDeletingEntryId(entry.id)}
                            className="text-gray-400 hover:text-red-600"
                          >
                            <TrashIcon className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-gray-500 text-center py-8">No time entries found</p>
              )}
            </div>
          </div>
        </div>

        {/* Analytics Sidebar */}
        <div className="space-y-6">
          {/* Project Analytics */}
          {analytics && (
            <div className="card">
              <div className="card-header">
                <h3 className="text-lg font-medium text-gray-900">Project Analytics</h3>
              </div>
              <div className="card-body">
                <div className="space-y-4">
                  <div>
                    <h4 className="font-medium text-gray-900 mb-2">Hours by Category</h4>
                    <div className="space-y-2">
                      {analytics.hoursByCategory.map((category) => (
                        <div key={category.category} className="flex justify-between items-center">
                          <span className="text-sm text-gray-600">{category.category}</span>
                          <span className="text-sm font-medium">{category.totalHours}h</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div>
                    <h4 className="font-medium text-gray-900 mb-2">Estimation vs Actual</h4>
                    <div className="space-y-2">
                      {analytics.estimationVsActual.slice(0, 5).map((task) => (
                        <div key={task.taskId} className="text-sm">
                          <div className="font-medium text-gray-900 truncate">{task.taskTitle}</div>
                          <div className="flex justify-between text-gray-600">
                            <span>Est: {task.estimatedHours}h</span>
                            <span>Act: {task.actualHours}h</span>
                            <span className={getVarianceColor(task.variance)}>
                              {task.variance > 0 ? '+' : ''}{task.variance.toFixed(1)}h
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Project Summary */}
          {stats && (
            <div className="card">
              <div className="card-header">
                <h3 className="text-lg font-medium text-gray-900">Project Summary</h3>
              </div>
              <div className="card-body">
                <div className="space-y-3">
                  {stats.summary.map((project) => (
                    <div key={project.projectId} className="flex justify-between items-center">
                      <div>
                        <p className="font-medium text-gray-900">{project.projectName}</p>
                        <p className="text-sm text-gray-600">{project.entryCount} entries</p>
                      </div>
                      <span className="text-lg font-medium text-gray-900">{project.totalHours}h</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Create/Edit Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md max-h-96 overflow-y-auto">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              {editingEntry ? 'Edit Time Entry' : 'Add Time Entry'}
            </h3>
            
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Project *
                </label>
                <Controller
                  name="projectId"
                  control={control}
                  render={({ field }) => (
                    <select {...field} className="form-select w-full">
                      <option value="">Select Project</option>
                      {projects.map((project) => (
                        <option key={project.id} value={project.id}>
                          {project.name}
                        </option>
                      ))}
                    </select>
                  )}
                />
                {errors.projectId && (
                  <p className="text-red-600 text-sm mt-1">{errors.projectId.message}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Task *
                </label>
                <Controller
                  name="taskId"
                  control={control}
                  render={({ field }) => (
                    <select {...field} className="form-select w-full" disabled={!watchedProjectId}>
                      <option value="">Select Task</option>
                      {tasks
                        .filter(task => task.projectId === watchedProjectId)
                        .map((task) => (
                          <option key={task.id} value={task.id}>
                            {task.title}
                          </option>
                        ))}
                    </select>
                  )}
                />
                {errors.taskId && (
                  <p className="text-red-600 text-sm mt-1">{errors.taskId.message}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Description *
                </label>
                <Controller
                  name="description"
                  control={control}
                  render={({ field }) => (
                    <textarea
                      {...field}
                      rows={3}
                      className="form-textarea w-full"
                      placeholder="What did you work on?"
                    />
                  )}
                />
                {errors.description && (
                  <p className="text-red-600 text-sm mt-1">{errors.description.message}</p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Hours *
                  </label>
                  <Controller
                    name="hours"
                    control={control}
                    render={({ field }) => (
                      <input
                        {...field}
                        type="number"
                        step="0.5"
                        min="0"
                        max="24"
                        className="form-input w-full"
                        onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                      />
                    )}
                  />
                  {errors.hours && (
                    <p className="text-red-600 text-sm mt-1">{errors.hours.message}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Date *
                  </label>
                  <Controller
                    name="date"
                    control={control}
                    render={({ field }) => (
                      <input
                        {...field}
                        type="date"
                        className="form-input w-full"
                      />
                    )}
                  />
                  {errors.date && (
                    <p className="text-red-600 text-sm mt-1">{errors.date.message}</p>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Category
                </label>
                <Controller
                  name="category"
                  control={control}
                  render={({ field }) => (
                    <select {...field} className="form-select w-full">
                      <option value="DEVELOPMENT">Development</option>
                      <option value="TESTING">Testing</option>
                      <option value="DESIGN">Design</option>
                      <option value="MEETING">Meeting</option>
                      <option value="DOCUMENTATION">Documentation</option>
                      <option value="OTHER">Other</option>
                    </select>
                  )}
                />
              </div>

              <div className="flex items-center">
                <Controller
                  name="billable"
                  control={control}
                  render={({ field }) => (
                    <input
                      {...field}
                      type="checkbox"
                      checked={field.value}
                      onChange={(e) => field.onChange(e.target.checked)}
                      className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                    />
                  )}
                />
                <label className="ml-2 text-sm text-gray-700">Billable</label>
              </div>

              <div className="flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => {
                    setShowCreateModal(false);
                    setEditingEntry(null);
                    reset();
                  }}
                  className="btn btn-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="btn btn-primary"
                >
                  {loading ? 'Saving...' : editingEntry ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deletingEntryId && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Delete Time Entry</h3>
            <p className="text-gray-600 mb-6">
              Are you sure you want to delete this time entry? This action cannot be undone.
            </p>
            <div className="flex justify-end space-x-3">
              <button
                onClick={() => setDeletingEntryId(null)}
                className="btn btn-secondary"
              >
                Cancel
              </button>
              <button
                onClick={() => handleDelete(deletingEntryId)}
                disabled={loading}
                className="btn btn-danger"
              >
                {loading ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TimeTracking; 