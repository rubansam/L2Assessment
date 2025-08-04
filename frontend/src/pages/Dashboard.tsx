import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { format } from 'date-fns';
import {
  FolderIcon,
  CheckCircleIcon,
  ClockIcon,
  ExclamationTriangleIcon,
  ArrowRightIcon,
  ClipboardDocumentListIcon,
  UserIcon,
  TrophyIcon,
} from '@heroicons/react/24/outline';
import { useAppDispatch, useAppSelector } from '../store/hooks.ts';
import { getDashboardDataRequest, clearError } from '../store/slices/dashboardSlice.ts';
import { Project, Task } from '../types/index.ts';
import { useRealTime } from '../hooks/useRealTime.ts';

const Dashboard: React.FC = () => {
  const dispatch = useAppDispatch();
  
  // Get data from Redux store
  const { stats, activeProjects, recentTasks, loading, error } = useAppSelector(state => state.dashboard);

  // Enable real-time updates
  useRealTime();

  // Load data on component mount
  useEffect(() => {
    dispatch(getDashboardDataRequest());
  }, [dispatch]);

  // Clear error on unmount
  useEffect(() => {
    return () => {
      dispatch(clearError());
    };
  }, [dispatch]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'ACTIVE':
        return 'bg-green-100 text-green-800';
      case 'COMPLETED':
        return 'bg-blue-100 text-blue-800';
      case 'ON_HOLD':
        return 'bg-yellow-100 text-yellow-800';
      case 'CANCELLED':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'URGENT':
        return 'bg-red-100 text-red-800';
      case 'HIGH':
        return 'bg-orange-100 text-orange-800';
      case 'MEDIUM':
        return 'bg-yellow-100 text-yellow-800';
      case 'LOW':
        return 'bg-green-100 text-green-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getTaskStatusColor = (status: string) => {
    switch (status) {
      case 'COMPLETED':
        return 'bg-green-100 text-green-800';
      case 'IN_PROGRESS':
        return 'bg-blue-100 text-blue-800';
      case 'ON_HOLD':
        return 'bg-yellow-100 text-yellow-800';
      case 'TODO':
        return 'bg-gray-100 text-gray-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  // Calculate completion percentage for bar chart
  const completionPercentage = stats?.totalTasks ? (stats.completedTasks / stats.totalTasks) * 100 : 0;

  // Create leaderboard data from completed tasks
  const leaderboardData = recentTasks
    .filter(task => task.status === 'COMPLETED')
    .reduce((acc, task) => {
      const assigneeName = task.assignee ? `${task.assignee.firstName} ${task.assignee.lastName}` : 'Unassigned';
      const existing = acc.find(item => item.name === assigneeName);
      if (existing) {
        existing.completedTasks += 1;
      } else {
        acc.push({ name: assigneeName, completedTasks: 1, avatar: task.assignee?.avatar });
      }
      return acc;
    }, [] as Array<{ name: string; completedTasks: number; avatar?: string | null }>)
    .sort((a, b) => b.completedTasks - a.completedTasks)
    .slice(0, 5);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-gray-600">Welcome back! Here's what's happening with your projects.</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <div className="card">
          <div className="card-body">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <FolderIcon className="h-6 w-6 text-primary-600" />
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">Active Projects</dt>
                  <dd className="text-lg font-medium text-gray-900">
                    {loading ? (
                      <div className="flex items-center">
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary-600 mr-2"></div>
                        <span className="text-gray-400">Loading...</span>
                      </div>
                    ) : (
                      stats?.totalActiveProjects || 0
                    )}
                  </dd>
                </dl>
              </div>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-body">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <ClipboardDocumentListIcon className="h-6 w-6 text-primary-600" />
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">Total Tasks</dt>
                  <dd className="text-lg font-medium text-gray-900">
                    {loading ? (
                      <div className="flex items-center">
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary-600 mr-2"></div>
                        <span className="text-gray-400">Loading...</span>
                      </div>
                    ) : (
                      stats?.totalTasks || 0
                    )}
                  </dd>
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
                  <dt className="text-sm font-medium text-gray-500 truncate">Completed Tasks</dt>
                  <dd className="text-lg font-medium text-gray-900">
                    {loading ? (
                      <div className="flex items-center">
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-green-600 mr-2"></div>
                        <span className="text-gray-400">Loading...</span>
                      </div>
                    ) : (
                      stats?.completedTasks || 0
                    )}
                  </dd>
                </dl>
              </div>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-body">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <ClockIcon className="h-6 w-6 text-primary-600" />
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">Pending Tasks</dt>
                  <dd className="text-lg font-medium text-gray-900">
                    {loading ? (
                      <div className="flex items-center">
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary-600 mr-2"></div>
                        <span className="text-gray-400">Loading...</span>
                      </div>
                    ) : (
                      stats?.pendingTasks || 0
                    )}
                  </dd>
                </dl>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Task Completion Chart and Leaderboard */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Task Completion Progress */}
        <div className="card">
          <div className="card-header">
            <h3 className="text-lg font-medium text-gray-900">Task Completion Progress</h3>
          </div>
          <div className="card-body">
            {loading ? (
              <div className="text-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600 mx-auto mb-4"></div>
                <p className="text-gray-500">Loading progress data...</p>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium text-gray-700">Completion Rate</span>
                  <span className="text-sm font-bold text-primary-600">{completionPercentage.toFixed(1)}%</span>
                </div>
                
                {/* Progress Bar */}
                <div className="w-full bg-gray-200 rounded-full h-4">
                  <div 
                    className="bg-primary-600 h-4 rounded-full transition-all duration-300"
                    style={{ width: `${completionPercentage}%` }}
                  ></div>
                </div>
                
                {/* Task Status Breakdown */}
                <div className="grid grid-cols-2 gap-4 mt-4">
                  <div className="text-center">
                    <div className="text-2xl font-bold text-green-600">{stats?.tasksByStatus?.COMPLETED || 0}</div>
                    <div className="text-sm text-gray-500">Completed</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-blue-600">{stats?.tasksByStatus?.IN_PROGRESS || 0}</div>
                    <div className="text-sm text-gray-500">In Progress</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-yellow-600">{stats?.tasksByStatus?.ON_HOLD || 0}</div>
                    <div className="text-sm text-gray-500">On Hold</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-gray-600">{stats?.tasksByStatus?.TODO || 0}</div>
                    <div className="text-sm text-gray-500">To Do</div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Leaderboard */}
        <div className="card">
          <div className="card-header">
            <h3 className="text-lg font-medium text-gray-900">Top Performers</h3>
            <TrophyIcon className="h-5 w-5 text-yellow-500" />
          </div>
          <div className="card-body">
            {loading ? (
              <div className="text-center py-4">
                <ExclamationTriangleIcon className="h-6 w-6 text-primary-600 animate-spin" />
                <p className="text-gray-500">Loading leaderboard...</p>
              </div>
            ) : error ? (
              <div className="text-center py-4 text-red-600">
                <ExclamationTriangleIcon className="h-6 w-6" />
                <p>{error}</p>
              </div>
            ) : (
              <div className="space-y-4">
                {leaderboardData.length > 0 ? (
                  leaderboardData.map((user, index) => (
                    <div key={user.name} className="flex items-center justify-between">
                      <div className="flex items-center">
                        <div className="flex-shrink-0 w-8 h-8 bg-primary-100 rounded-full flex items-center justify-center">
                          {user.avatar ? (
                            <img src={user.avatar} alt={user.name} className="w-8 h-8 rounded-full" />
                          ) : (
                            <UserIcon className="h-4 w-4 text-primary-600" />
                          )}
                        </div>
                        <div className="ml-3">
                          <p className="text-sm font-medium text-gray-900">{user.name}</p>
                          <p className="text-xs text-gray-500">{user.completedTasks} tasks completed</p>
                        </div>
                      </div>
                      <div className="flex items-center">
                        {index === 0 && <TrophyIcon className="h-4 w-4 text-yellow-500 mr-2" />}
                        <span className="text-sm font-bold text-primary-600">#{index + 1}</span>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-gray-500 text-center py-4">No completed tasks yet</p>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Projects and Tasks Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Active Projects */}
        <div className="card">
          <div className="card-header">
            <h3 className="text-lg font-medium text-gray-900">Active Projects</h3>
            <Link to="/projects" className="text-sm text-primary-600 hover:text-primary-500">
              View all
            </Link>
          </div>
          <div className="card-body">
            {loading ? (
              <div className="text-center py-4">
                <ExclamationTriangleIcon className="h-6 w-6 text-primary-600 animate-spin" />
                <p className="text-gray-500">Loading projects...</p>
              </div>
            ) : error ? (
              <div className="text-center py-4 text-red-600">
                <ExclamationTriangleIcon className="h-6 w-6" />
                <p>{error}</p>
              </div>
            ) : (
              <div className="space-y-4">
                {activeProjects?.length > 0 ? (
                  activeProjects.slice(0, 5).map((project: Project) => (
                    <div key={project.id} className="flex items-center justify-between">
                      <div className="flex items-center">
                        <FolderIcon className="h-5 w-5 text-gray-400 mr-3" />
                        <div>
                          <p className="text-sm font-medium text-gray-900">{project.name}</p>
                          <p className="text-xs text-gray-500">
                            {project._count?.tasks || 0} tasks • {project._count?.milestones || 0} milestones
                          </p>
                        </div>
                      </div>
                      <span className={`badge ${getStatusColor(project.status)}`}>
                        {project.status}
                      </span>
                    </div>
                  ))
                ) : (
                  <p className="text-gray-500 text-center py-4">No active projects found</p>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Recent Tasks */}
        <div className="card">
          <div className="card-header">
            <h3 className="text-lg font-medium text-gray-900">Recent Tasks</h3>
            <Link to="/tasks" className="text-sm text-primary-600 hover:text-primary-500">
              View all
            </Link>
          </div>
          <div className="card-body">
            {loading ? (
              <div className="text-center py-4">
                <ExclamationTriangleIcon className="h-6 w-6 text-primary-600 animate-spin" />
                <p className="text-gray-500">Loading tasks...</p>
              </div>
            ) : error ? (
              <div className="text-center py-4 text-red-600">
                <ExclamationTriangleIcon className="h-6 w-6" />
                <p>{error}</p>
              </div>
            ) : (
              <div className="space-y-4">
                {recentTasks?.length > 0 ? (
                  recentTasks.slice(0, 5).map((task: Task) => (
                    <div key={task.id} className="flex items-center justify-between">
                      <div className="flex items-center">
                        <ClipboardDocumentListIcon className="h-5 w-5 text-gray-400 mr-3" />
                        <div>
                          <p className="text-sm font-medium text-gray-900">{task.title}</p>
                          <p className="text-xs text-gray-500">{task.project?.name || 'Unknown Project'}</p>
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        <span className={`badge ${getPriorityColor(task.priority)}`}>
                          {task.priority}
                        </span>
                        <span className={`badge ${getTaskStatusColor(task.status)}`}>
                          {task.status}
                        </span>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-gray-500 text-center py-4">No recent tasks found</p>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard; 