import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { format } from 'date-fns';
import {
  FolderIcon,
  UserGroupIcon,
  CalendarIcon,
  CheckCircleIcon,
  FlagIcon,
  PlusIcon,
  PencilIcon,
  ChatBubbleLeftRightIcon,
} from '@heroicons/react/24/outline';
import { useAppDispatch, useAppSelector } from '../store/hooks.ts';
import { getProjectRequest } from '../store/slices/projectSlice.ts';
import ProjectChat from '../components/ProjectChat.tsx';

const ProjectDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const dispatch = useAppDispatch();
  const { currentProject, loading, error } = useAppSelector(state => state.projects);
  const { user } = useAppSelector(state => state.auth);
  const [activeTab, setActiveTab] = useState<'overview' | 'tasks' | 'milestones' | 'team' | 'chat'>('overview');

  useEffect(() => {
    if (id) {
      dispatch(getProjectRequest(id));
    }
  }, [dispatch, id]);

  // Check if user can edit this project
  const canEditProject = () => {
    if (!user || !currentProject) return false;
    
    // ADMIN and MANAGER can edit any project
    if (['ADMIN', 'MANAGER'].includes(user.role)) {
      return true;
    }
    
    // Check if user is project OWNER or MANAGER
    const userMember = currentProject.members?.find((member: any) => member.userId === user.id);
    return userMember && ['OWNER', 'MANAGER'].includes(userMember.role);
  };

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

  const getTaskStatusColor = (status: string) => {
    switch (status) {
      case 'DONE':
        return 'bg-green-100 text-green-800';
      case 'IN_PROGRESS':
        return 'bg-blue-100 text-blue-800';
      case 'REVIEW':
        return 'bg-yellow-100 text-yellow-800';
      case 'TODO':
        return 'bg-gray-100 text-gray-800';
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

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="loading-spinner"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-4xl mx-auto p-6">
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <p className="text-red-600">{error}</p>
        </div>
      </div>
    );
  }

  if (!currentProject) {
    return (
      <div className="max-w-4xl mx-auto p-6">
        <div className="text-center py-12">
          <FolderIcon className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">Project not found</h3>
          <Link to="/projects" className="btn btn-primary">
            Back to Projects
          </Link>
        </div>
      </div>
    );
  }

  const project = currentProject;

  return (
    <div className="max-w-7xl mx-auto p-6">
      {/* Project Header */}
      <div className="mb-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">{currentProject?.name}</h1>
            <p className="text-gray-600 mt-2">{currentProject?.description}</p>
          </div>
          {canEditProject() && (
            <Link
              to={`/projects/${id}/edit`}
              className="btn btn-primary"
            >
              <PencilIcon className="h-4 w-4 mr-2" />
              Edit Project
            </Link>
          )}
        </div>

        {/* Project Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mt-6">
          <div className="card">
            <div className="card-body">
              <div className="flex items-center">
                <FolderIcon className="h-6 w-6 text-primary-600" />
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-500">Status</p>
                  <p className={`text-lg font-semibold ${getStatusColor(currentProject?.status || '')}`}>
                    {currentProject?.status}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-body">
              <div className="flex items-center">
                <UserGroupIcon className="h-6 w-6 text-primary-600" />
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-500">Team Members</p>
                  <p className="text-lg font-semibold text-gray-900">
                    {currentProject?.members?.length || 0}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-body">
              <div className="flex items-center">
                <CheckCircleIcon className="h-6 w-6 text-primary-600" />
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-500">Tasks</p>
                  <p className="text-lg font-semibold text-gray-900">
                    {currentProject?.tasks?.length || 0}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-body">
              <div className="flex items-center">
                <CalendarIcon className="h-6 w-6 text-primary-600" />
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-500">Due Date</p>
                  <p className="text-lg font-semibold text-gray-900">
                    {currentProject?.endDate ? format(new Date(currentProject.endDate), 'MMM dd, yyyy') : 'No due date'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200 mb-6">
        <nav className="-mb-px flex space-x-8">
          <button
            onClick={() => setActiveTab('overview')}
            className={`py-2 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'overview'
                ? 'border-primary-500 text-primary-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            Overview
          </button>
          <button
            onClick={() => setActiveTab('tasks')}
            className={`py-2 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'tasks'
                ? 'border-primary-500 text-primary-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            Tasks
          </button>
          <button
            onClick={() => setActiveTab('milestones')}
            className={`py-2 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'milestones'
                ? 'border-primary-500 text-primary-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            Milestones
          </button>
          <button
            onClick={() => setActiveTab('team')}
            className={`py-2 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'team'
                ? 'border-primary-500 text-primary-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            Team
          </button>
          <button
            onClick={() => setActiveTab('chat')}
            className={`py-2 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'chat'
                ? 'border-primary-500 text-primary-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            <ChatBubbleLeftRightIcon className="h-4 w-4 inline mr-1" />
            Chat
          </button>
        </nav>
      </div>

      {/* Tab Content */}
      <div className="min-h-96">
        {activeTab === 'overview' && (
          <div className="space-y-6">
            {/* Project Overview Content */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Project Stats */}
              <div className="lg:col-span-2">
                <div className="card">
                  <div className="card-header">
                    <h3 className="text-lg font-medium text-gray-900">Project Statistics</h3>
                  </div>
                  <div className="card-body">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      <div className="text-center">
                        <div className="text-2xl font-bold text-primary-600">
                          {project._count?.tasks || 0}
                        </div>
                        <div className="text-sm text-gray-600">Total Tasks</div>
                      </div>
                      <div className="text-center">
                        <div className="text-2xl font-bold text-green-600">
                          {project.tasks?.filter((t: any) => t.status === 'DONE').length || 0}
                        </div>
                        <div className="text-sm text-gray-600">Completed</div>
                      </div>
                      <div className="text-center">
                        <div className="text-2xl font-bold text-blue-600">
                          {project._count?.milestones || 0}
                        </div>
                        <div className="text-sm text-gray-600">Milestones</div>
                      </div>
                      <div className="text-center">
                        <div className="text-2xl font-bold text-purple-600">
                          {project.members?.length || 0}
                        </div>
                        <div className="text-sm text-gray-600">Team Members</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Project Timeline */}
              <div className="card">
                <div className="card-header">
                  <h3 className="text-lg font-medium text-gray-900">Timeline</h3>
                </div>
                <div className="card-body">
                  <div className="space-y-4">
                    <div className="flex items-center text-sm">
                      <CalendarIcon className="h-4 w-4 text-gray-400 mr-3" />
                      <div>
                        <div className="font-medium">Start Date</div>
                        <div className="text-gray-600">
                          {format(new Date(project.startDate), 'MMM dd, yyyy')}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center text-sm">
                      <CalendarIcon className="h-4 w-4 text-gray-400 mr-3" />
                      <div>
                        <div className="font-medium">End Date</div>
                        <div className="text-gray-600">
                          {project.endDate 
                            ? format(new Date(project.endDate), 'MMM dd, yyyy')
                            : 'Ongoing'
                          }
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'tasks' && (
          <div className="space-y-6">
            {/* Tasks Content */}
            <div className="card">
              <div className="card-header">
                <h3 className="text-lg font-medium text-gray-900">Tasks</h3>
                <Link to="/tasks" className="btn btn-primary btn-sm">
                  <PlusIcon className="h-4 w-4 mr-2" />
                  Add Task
                </Link>
              </div>
              <div className="card-body">
                {project.tasks && project.tasks.length > 0 ? (
                  <div className="space-y-4">
                    {project.tasks.map((task: any) => (
                      <div key={task.id} className="flex items-center justify-between p-4 border border-gray-200 rounded-lg">
                        <div className="flex items-center space-x-4">
                          <div>
                            <h4 className="font-medium text-gray-900">
                              <Link 
                                to={`/tasks/${task.id}`}
                                className="hover:text-primary-600"
                              >
                                {task.title}
                              </Link>
                            </h4>
                            <p className="text-sm text-gray-600">{task.description}</p>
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
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-500 text-center py-8">No tasks found</p>
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'milestones' && (
          <div className="space-y-6">
            {/* Milestones Content */}
            <div className="card">
              <div className="card-header">
                <h3 className="text-lg font-medium text-gray-900">Milestones</h3>
              </div>
              <div className="card-body">
                {project.milestones && project.milestones.length > 0 ? (
                  <div className="space-y-4">
                    {project.milestones.map((milestone: any) => (
                      <div key={milestone.id} className="flex items-center justify-between p-4 border border-gray-200 rounded-lg">
                        <div className="flex items-center space-x-4">
                          <FlagIcon className="h-5 w-5 text-gray-400" />
                          <div>
                            <h4 className="font-medium text-gray-900">{milestone.title}</h4>
                            {milestone.description && (
                              <p className="text-sm text-gray-600">{milestone.description}</p>
                            )}
                            <p className="text-sm text-gray-500">
                              Due: {format(new Date(milestone.dueDate), 'MMM dd, yyyy')}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center space-x-2">
                          {milestone.completed ? (
                            <span className="badge bg-green-100 text-green-800">
                              Completed
                            </span>
                          ) : (
                            <span className="badge bg-gray-100 text-gray-800">
                              Pending
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-500 text-center py-8">No milestones found</p>
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'team' && (
          <div className="space-y-6">
            {/* Team Content */}
            <div className="card">
              <div className="card-header">
                <h3 className="text-lg font-medium text-gray-900">Team Members</h3>
              </div>
              <div className="card-body">
                {project.members && project.members.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {project.members.map((member: any) => (
                      <div key={member.userId} className="flex items-center space-x-3 p-3 border border-gray-200 rounded-lg">
                        <div className="w-10 h-10 rounded-full bg-primary-100 flex items-center justify-center text-sm font-medium text-primary-600">
                          {member.user.firstName.charAt(0)}{member.user.lastName.charAt(0)}
                        </div>
                        <div>
                          <h4 className="font-medium text-gray-900">
                            {member.user.firstName} {member.user.lastName}
                          </h4>
                          <p className="text-sm text-gray-600">{member.user.email}</p>
                          <span className={`badge ${getStatusColor(member.role)}`}>
                            {member.role}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-500 text-center py-8">No team members found</p>
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'chat' && (
          <ProjectChat projectId={id!} />
        )}
      </div>
    </div>
  );
};

export default ProjectDetail; 