import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { format } from 'date-fns';
import {
  PencilIcon,
  TrashIcon,
  UserIcon,
  CalendarIcon,
  FlagIcon,
  CheckCircleIcon,
  ClockIcon,
  ExclamationTriangleIcon,
  PlusIcon,
  ChatBubbleLeftIcon,
  PaperAirplaneIcon,
  CurrencyDollarIcon,
  ArrowLeftIcon,
  FolderIcon,
} from '@heroicons/react/24/outline';
import { useAppDispatch, useAppSelector } from '../store/hooks.ts';
import { Task, User, CreateTimeEntryData } from '../types/index.ts';
import { timeEntriesApi, tasksApi } from '../services/api.ts';
import {
  getTaskRequest,
  updateTaskRequest,
  deleteTaskRequest,
  clearError,
} from '../store/slices/taskSlice.ts';

// Validation schema for worklog
const worklogSchema = z.object({
  description: z.string().min(1, 'Description is required'),
  hours: z.number().min(0.1, 'Hours must be at least 0.1'),
  date: z.string().min(1, 'Date is required'),
});

type WorklogForm = z.infer<typeof worklogSchema>;

const TaskDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const { user } = useAppSelector(state => state.auth);
  const { currentTask, loading, error } = useAppSelector(state => state.tasks);
  
  // State
  const [showWorklogModal, setShowWorklogModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showCommentModal, setShowCommentModal] = useState(false);
  const [onHoldReason, setOnHoldReason] = useState('');
  const [wasLoading, setWasLoading] = useState(false);
  const [newComment, setNewComment] = useState('');

  // Worklog form
  const {
    control: worklogControl,
    handleSubmit: handleWorklogSubmit,
    formState: { errors: worklogErrors },
    reset: resetWorklog,
    setValue: setWorklogValue,
  } = useForm<WorklogForm>({
    resolver: zodResolver(worklogSchema),
    defaultValues: {
      description: '',
      hours: 0,
      date: format(new Date(), 'yyyy-MM-dd'),
    }
  });

  // Load task data
  useEffect(() => {
    if (id) {
      dispatch(getTaskRequest(id));
    }
  }, [id, dispatch]);

  // Set on-hold reason when task loads
  useEffect(() => {
    if (currentTask) {
      setOnHoldReason(currentTask.onHoldReason || '');
    }
  }, [currentTask]);

  // Track loading state changes
  useEffect(() => {
    // Track when loading starts
    if (loading) {
      setWasLoading(true);
    }
    
    // When loading stops and we were previously loading, close modals
    if (!loading && wasLoading && !error) {
      if (showWorklogModal) {
        setShowWorklogModal(false);
        resetWorklog();
      }
      setWasLoading(false);
    }
    
    // Reset wasLoading when error occurs
    if (error && wasLoading) {
      setWasLoading(false);
    }
  }, [loading, error, wasLoading, showWorklogModal, resetWorklog]);

  const handleStatusChange = async (newStatus: string) => {
    if (!currentTask) return;
    
    try {
      const updateData: any = { status: newStatus };
      
      // If setting to ON_HOLD, prompt for reason
      if (newStatus === 'ON_HOLD' && !onHoldReason) {
        const reason = prompt('Please provide a reason for putting this task on hold:');
        if (reason) {
          updateData.onHoldReason = reason;
          setOnHoldReason(reason);
        } else {
          return; // User cancelled
        }
      }
      
      dispatch(updateTaskRequest({ id: currentTask.id, data: updateData }));
    } catch (error) {
      console.error('Failed to update task status:', error);
    }
  };

  const handleDelete = async () => {
    if (!currentTask) return;
    
    try {
      dispatch(deleteTaskRequest(currentTask.id));
      navigate('/tasks');
    } catch (error) {
      console.error('Failed to delete task:', error);
    }
  };

  const onSubmitWorklog = async (data: WorklogForm) => {
    if (!currentTask) return;
    
    try {
      const worklogData: CreateTimeEntryData = {
        ...data,
        taskId: currentTask.id,
        projectId: currentTask.projectId, // Add the required projectId
        hours: Number(data.hours), // Ensure hours is a number
      };
      
      await timeEntriesApi.create(worklogData);
      // Modal will be closed by the loading state tracking useEffect
      resetWorklog();
      // Reload task to get updated worklog
      dispatch(getTaskRequest(currentTask.id));
    } catch (error) {
      console.error('Failed to add worklog:', error);
    }
  };

  const onSubmitComment = async () => {
    if (!currentTask || !newComment.trim()) return;
    
    try {
      await tasksApi.addComment(currentTask.id, { content: newComment.trim() });
      setNewComment('');
      setShowCommentModal(false);
      // Reload task to get updated comments
      dispatch(getTaskRequest(currentTask.id));
    } catch (error) {
      console.error('Failed to add comment:', error);
    }
  };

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

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="loading-spinner"></div>
      </div>
    );
  }

  if (!currentTask) {
    return (
      <div className="text-center py-12">
        <h3 className="text-lg font-medium text-gray-900 mb-2">Task not found</h3>
        <p className="text-gray-600">The task you're looking for doesn't exist.</p>
        <button
          onClick={() => navigate('/tasks')}
          className="btn btn-primary mt-4"
        >
          Back to Tasks
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center">
          <button
            onClick={() => navigate('/tasks')}
            className="mr-4 p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <ArrowLeftIcon className="h-5 w-5" />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{currentTask.title}</h1>
            <p className="text-gray-600">Task details and worklog</p>
          </div>
        </div>
        <div className="flex items-center space-x-2">
          <button
            onClick={() => setShowEditModal(true)}
            className="btn btn-secondary"
          >
            <PencilIcon className="h-4 w-4 mr-2" />
            Edit
          </button>
          <button
            onClick={handleDelete}
            className="btn btn-danger"
          >
            <TrashIcon className="h-4 w-4 mr-2" />
            Delete
          </button>
        </div>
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

      {/* Task Information */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Task Details */}
        <div className="lg:col-span-2 space-y-6">
          {/* Basic Info */}
          <div className="card">
            <div className="card-header">
              <h2 className="text-lg font-semibold text-gray-900">Task Information</h2>
            </div>
            <div className="card-body space-y-4">
              <div className="flex items-center space-x-3">
                <span className={`badge ${getStatusColor(currentTask.status)}`}>
                  {currentTask.status}
                </span>
                <span className={`badge ${getPriorityColor(currentTask.priority)}`}>
                  {currentTask.priority}
                </span>
              </div>

              {currentTask.description && (
                <div>
                  <h3 className="text-sm font-medium text-gray-700 mb-2">Description</h3>
                  <p className="text-gray-900">{currentTask.description}</p>
                </div>
              )}

              {currentTask.status === 'ON_HOLD' && onHoldReason && (
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                  <div className="flex items-start">
                    <ExclamationTriangleIcon className="h-5 w-5 text-yellow-600 mr-2 mt-0.5" />
                    <div>
                      <h3 className="text-sm font-medium text-yellow-800">On Hold Reason</h3>
                      <p className="text-sm text-yellow-700 mt-1">{onHoldReason}</p>
                    </div>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div>
                  <label className="text-sm font-medium text-gray-700">Project</label>
                  <div className="flex items-center mt-1">
                    <FolderIcon className="h-4 w-4 text-gray-400 mr-2" />
                    <span className="text-sm text-gray-900">{currentTask.project?.name || 'Unknown'}</span>
                  </div>
                </div>

                {currentTask.assignee && (
                  <div>
                    <label className="text-sm font-medium text-gray-700">Assignee</label>
                    <div className="flex items-center mt-1">
                      <UserIcon className="h-4 w-4 text-gray-400 mr-2" />
                      <span className="text-sm text-gray-900">
                        {currentTask.assignee.firstName} {currentTask.assignee.lastName}
                      </span>
                    </div>
                  </div>
                )}

                {currentTask.dueDate && (
                  <div>
                    <label className="text-sm font-medium text-gray-700">Due Date</label>
                    <div className="flex items-center mt-1">
                      <CalendarIcon className="h-4 w-4 text-gray-400 mr-2" />
                      <span className="text-sm text-gray-900">
                        {format(new Date(currentTask.dueDate), 'MMM dd, yyyy')}
                      </span>
                    </div>
                  </div>
                )}

                <div>
                  <label className="text-sm font-medium text-gray-700">Created</label>
                  <div className="flex items-center mt-1">
                    <CalendarIcon className="h-4 w-4 text-gray-400 mr-2" />
                    <span className="text-sm text-gray-900">
                      {format(new Date(currentTask.createdAt), 'MMM dd, yyyy')}
                    </span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                {currentTask.estimatedHours && (
                  <div>
                    <label className="text-sm font-medium text-gray-700">Estimated Hours</label>
                    <div className="flex items-center mt-1">
                      <ClockIcon className="h-4 w-4 text-gray-400 mr-2" />
                      <span className="text-sm text-gray-900">{currentTask.estimatedHours}h</span>
                    </div>
                  </div>
                )}

                {currentTask.storyPoints && (
                  <div>
                    <label className="text-sm font-medium text-gray-700">Story Points</label>
                    <div className="flex items-center mt-1">
                      <FlagIcon className="h-4 w-4 text-gray-400 mr-2" />
                      <span className="text-sm text-gray-900">{currentTask.storyPoints} SP</span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Worklog */}
          <div className="card">
            <div className="card-header">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold text-gray-900">Worklog</h2>
                <button
                  onClick={() => setShowWorklogModal(true)}
                  className="btn btn-primary"
                >
                  <PlusIcon className="h-4 w-4 mr-2" />
                  Add Entry
                </button>
              </div>
            </div>
            <div className="card-body">
              {currentTask.timeEntries && currentTask.timeEntries.length > 0 ? (
                <div className="space-y-4">
                  {currentTask.timeEntries.map((entry) => (
                    <div key={entry.id} className="border border-gray-200 rounded-lg p-4">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <p className="text-sm font-medium text-gray-900">{entry.description}</p>
                          <div className="flex items-center space-x-4 mt-2 text-sm text-gray-500">
                            <span className="flex items-center">
                              <ClockIcon className="h-4 w-4 mr-1" />
                              {entry.hours}h
                            </span>
                            <span className="flex items-center">
                              <CalendarIcon className="h-4 w-4 mr-1" />
                              {format(new Date(entry.date), 'MMM dd, yyyy')}
                            </span>
                            <span className="flex items-center">
                              <UserIcon className="h-4 w-4 mr-1" />
                              {entry.user?.firstName} {entry.user?.lastName}
                            </span>
                            {entry.billable && (
                              <span className="flex items-center text-green-600">
                                <span className="w-2 h-2 bg-green-500 rounded-full mr-1"></span>
                                Billable
                              </span>
                            )}
                          </div>
                          {entry.category && (
                            <div className="mt-2">
                              <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                                {entry.category}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                  
                  {/* Summary */}
                  <div className="mt-4 p-3 bg-gray-50 rounded-lg">
                    <div className="flex justify-between items-center text-sm">
                      <span className="font-medium text-gray-700">Total Hours:</span>
                      <span className="font-bold text-gray-900">
                        {currentTask.timeEntries.reduce((total, entry) => total + entry.hours, 0)}h
                      </span>
                    </div>
                    {currentTask.estimatedHours && (
                      <div className="flex justify-between items-center text-sm mt-1">
                        <span className="text-gray-600">vs Estimated:</span>
                        <span className={`font-medium ${
                          currentTask.timeEntries.reduce((total, entry) => total + entry.hours, 0) > currentTask.estimatedHours 
                            ? 'text-red-600' 
                            : 'text-green-600'
                        }`}>
                          {currentTask.estimatedHours}h
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <p className="text-gray-500 text-center py-4">No worklog entries yet</p>
              )}
            </div>
          </div>

          {/* Comments */}
          <div className="card">
            <div className="card-header">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold text-gray-900">Comments</h2>
                <button
                  onClick={() => setShowCommentModal(true)}
                  className="btn btn-secondary"
                >
                  <PlusIcon className="h-4 w-4 mr-2" />
                  Add Comment
                </button>
              </div>
            </div>
            <div className="card-body">
              {currentTask.comments && currentTask.comments.length > 0 ? (
                <div className="space-y-4">
                  {currentTask.comments.map((comment) => (
                    <div key={comment.id} className="border border-gray-200 rounded-lg p-4">
                      <div className="flex items-start space-x-3">
                        <ChatBubbleLeftIcon className="h-5 w-5 text-gray-400 mt-1" />
                        <div className="flex-1">
                          <div className="flex items-center space-x-2 mb-2">
                            <span className="text-sm font-medium text-gray-900">
                              {comment.user.firstName} {comment.user.lastName}
                            </span>
                            <span className="text-sm text-gray-500">
                              {format(new Date(comment.createdAt), 'MMM dd, yyyy HH:mm')}
                            </span>
                          </div>
                          <p className="text-gray-900">{comment.content}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-gray-500 text-center py-4">No comments yet</p>
              )}
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Status Management */}
          <div className="card">
            <div className="card-header">
              <h3 className="text-lg font-semibold text-gray-900">Status Management</h3>
            </div>
            <div className="card-body space-y-3">
              <button
                onClick={() => handleStatusChange('TODO')}
                className={`w-full text-left p-3 rounded-lg border transition-colors ${
                  currentTask.status === 'TODO' 
                    ? 'border-blue-500 bg-blue-50' 
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-medium">To Do</span>
                  {currentTask.status === 'TODO' && <div className="w-2 h-2 bg-blue-500 rounded-full"></div>}
                </div>
              </button>

              <button
                onClick={() => handleStatusChange('IN_PROGRESS')}
                className={`w-full text-left p-3 rounded-lg border transition-colors ${
                  currentTask.status === 'IN_PROGRESS' 
                    ? 'border-blue-500 bg-blue-50' 
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-medium">In Progress</span>
                  {currentTask.status === 'IN_PROGRESS' && <div className="w-2 h-2 bg-blue-500 rounded-full"></div>}
                </div>
              </button>

              <button
                onClick={() => handleStatusChange('ON_HOLD')}
                className={`w-full text-left p-3 rounded-lg border transition-colors ${
                  currentTask.status === 'ON_HOLD' 
                    ? 'border-yellow-500 bg-yellow-50' 
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-medium">On Hold</span>
                  {currentTask.status === 'ON_HOLD' && <div className="w-2 h-2 bg-yellow-500 rounded-full"></div>}
                </div>
              </button>

              <button
                onClick={() => handleStatusChange('COMPLETED')}
                className={`w-full text-left p-3 rounded-lg border transition-colors ${
                  currentTask.status === 'COMPLETED' 
                    ? 'border-green-500 bg-green-50' 
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-medium">Completed</span>
                  {currentTask.status === 'COMPLETED' && <div className="w-2 h-2 bg-green-500 rounded-full"></div>}
                </div>
              </button>
            </div>
          </div>

          {/* Task Stats */}
          <div className="card">
            <div className="card-header">
              <h3 className="text-lg font-semibold text-gray-900">Task Statistics</h3>
            </div>
            <div className="card-body space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="text-center p-3 bg-blue-50 rounded-lg">
                  <p className="text-2xl font-bold text-blue-900">
                    {currentTask.estimatedHours || 0}h
                  </p>
                  <p className="text-sm text-blue-700">Estimated Hours</p>
                </div>
                
                <div className="text-center p-3 bg-green-50 rounded-lg">
                  <p className="text-2xl font-bold text-green-900">
                    {currentTask.timeEntries?.reduce((total, entry) => total + entry.hours, 0) || 0}h
                  </p>
                  <p className="text-sm text-green-700">Actual Hours</p>
                </div>
              </div>
              
              {/* Time Variance */}
              {currentTask.estimatedHours && (
                <div className="text-center p-3 bg-gray-50 rounded-lg">
                  {(() => {
                    const estimated = currentTask.estimatedHours;
                    const actual = currentTask.timeEntries?.reduce((total, entry) => total + entry.hours, 0) || 0;
                    const variance = actual - estimated;
                    const variancePercentage = estimated > 0 ? (variance / estimated) * 100 : 0;
                    
                    return (
                      <div>
                        <p className={`text-lg font-semibold ${variance > 0 ? 'text-red-600' : variance < 0 ? 'text-green-600' : 'text-gray-600'}`}>
                          {variance > 0 ? '+' : ''}{variance.toFixed(1)}h ({variancePercentage > 0 ? '+' : ''}{variancePercentage.toFixed(1)}%)
                        </p>
                        <p className="text-sm text-gray-600">
                          {variance > 0 ? 'Over Budget' : variance < 0 ? 'Under Budget' : 'On Budget'}
                        </p>
                      </div>
                    );
                  })()}
                </div>
              )}
              
              <div className="text-center">
                <p className="text-2xl font-bold text-gray-900">
                  {currentTask.comments?.length || 0}
                </p>
                <p className="text-sm text-gray-500">Comments</p>
              </div>
              
              <div className="text-center">
                <p className="text-2xl font-bold text-gray-900">
                  {currentTask.timeEntries?.length || 0}
                </p>
                <p className="text-sm text-gray-500">Worklog Entries</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Add Worklog Modal */}
      {showWorklogModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Add Worklog Entry</h3>
            
            <form onSubmit={handleWorklogSubmit(onSubmitWorklog)} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Description *
                </label>
                <Controller
                  name="description"
                  control={worklogControl}
                  render={({ field }) => (
                    <textarea
                      {...field}
                      rows={3}
                      className="form-textarea w-full"
                      placeholder="What did you work on?"
                    />
                  )}
                />
                {worklogErrors.description && (
                  <p className="text-red-600 text-sm mt-1">{worklogErrors.description.message}</p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Hours *
                  </label>
                  <Controller
                    name="hours"
                    control={worklogControl}
                    render={({ field }) => (
                      <input
                        {...field}
                        type="number"
                        min="0.1"
                        step="0.1"
                        className="form-input w-full"
                        placeholder="0"
                        onChange={(e) => field.onChange(parseFloat(e.target.value))}
                      />
                    )}
                  />
                  {worklogErrors.hours && (
                    <p className="text-red-600 text-sm mt-1">{worklogErrors.hours.message}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Date *
                  </label>
                  <Controller
                    name="date"
                    control={worklogControl}
                    render={({ field }) => (
                      <input
                        {...field}
                        type="date"
                        className="form-input w-full"
                      />
                    )}
                  />
                  {worklogErrors.date && (
                    <p className="text-red-600 text-sm mt-1">{worklogErrors.date.message}</p>
                  )}
                </div>
              </div>

              <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200">
                <button
                  type="button"
                  onClick={() => {
                    setShowWorklogModal(false);
                    resetWorklog();
                  }}
                  className="btn btn-secondary"
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Add Entry
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Comment Modal */}
      {showCommentModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Add Comment</h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Comment *
                </label>
                <textarea
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  rows={4}
                  className="form-textarea w-full"
                  placeholder="Write your comment..."
                />
              </div>

              <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200">
                <button
                  type="button"
                  onClick={() => {
                    setShowCommentModal(false);
                    setNewComment('');
                  }}
                  className="btn btn-secondary"
                >
                  Cancel
                </button>
                <button 
                  onClick={onSubmitComment}
                  disabled={!newComment.trim()}
                  className="btn btn-primary"
                >
                  Add Comment
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TaskDetail; 