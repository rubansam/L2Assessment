import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { format } from 'date-fns';
import {
  PlusIcon,
  FolderIcon,
  UserGroupIcon,
  CalendarIcon,
  CheckCircleIcon,
  ClockIcon,
  PencilIcon,
  TrashIcon,
} from '@heroicons/react/24/outline';
import { useAppDispatch, useAppSelector } from '../store/hooks.ts';
import { getProjectsRequest, deleteProjectRequest } from '../store/slices/projectSlice.ts';
import { 
  canCreateProjects, 
  canEditProjects, 
  canDeleteProjects,
  canViewAllData 
} from '../utils/roleUtils.ts';

const Projects: React.FC = () => {
  const dispatch = useAppDispatch();
  const { projects, loading, error } = useAppSelector(state => state.projects);
  const { user } = useAppSelector(state => state.auth);
  const [deleteProjectId, setDeleteProjectId] = useState<string | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  useEffect(() => {
    dispatch(getProjectsRequest({}));
  }, [dispatch]);

  // Check if user can edit projects
  const canEditProject = (project: any) => {
    if (!user) return false;
    
    // ADMIN and MANAGER can edit any project
    if (['ADMIN', 'MANAGER'].includes(user.role)) {
      return true;
    }
    
    // Check if user is project OWNER or MANAGER
    const userMember = project.members?.find((member: any) => member.userId === user.id);
    return userMember && ['OWNER', 'MANAGER'].includes(userMember.role);
  };

  // Check if user can delete projects
  const canDeleteProject = (project: any) => {
    if (!user) return false;
    
    // Only ADMIN can delete projects
    if (user.role === 'ADMIN') {
      return true;
    }
    
    // Check if user is project OWNER
    const userMember = project.members?.find((member: any) => member.userId === user.id);
    return userMember && userMember.role === 'OWNER';
  };

  // Handle delete project
  const handleDeleteProject = async (projectId: string) => {
    try {
      await dispatch(deleteProjectRequest(projectId));
      setShowDeleteConfirm(false);
      setDeleteProjectId(null);
    } catch (error) {
      console.error('Failed to delete project:', error);
    }
  };

  // Open delete confirmation dialog
  const openDeleteConfirm = (projectId: string) => {
    setDeleteProjectId(projectId);
    setShowDeleteConfirm(true);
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

  const getProgressPercentage = (project: any) => {
    // For now, return a placeholder percentage
    // In a real app, you'd calculate this based on completed tasks vs total tasks
    return Math.floor(Math.random() * 100);
  };

  // Helper function to safely get count
  const getProjectCount = (project: any, field: 'tasks' | 'milestones') => {
    return project._count?.[field] || 0;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="loading-spinner"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Projects</h1>
          <p className="text-gray-600">
            {canViewAllData(user) 
              ? 'Manage all projects and track progress' 
              : 'View your assigned projects and track progress'
            }
          </p>
        </div>
        {canCreateProjects(user) && (
          <Link
            to="/projects/create"
            className="btn btn-primary"
          >
            <PlusIcon className="h-5 w-5 mr-2" />
            Create Project
          </Link>
        )}
      </div>

      {/* Error Display */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <p className="text-red-600">{error}</p>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <div className="flex items-center mb-4">
              <TrashIcon className="h-6 w-6 text-red-600 mr-3" />
              <h3 className="text-lg font-semibold text-gray-900">Delete Project</h3>
            </div>
            <p className="text-gray-600 mb-6">
              Are you sure you want to delete this project? This action cannot be undone and will permanently remove the project and all associated data.
            </p>
            <div className="flex justify-end space-x-3">
              <button
                onClick={() => {
                  setShowDeleteConfirm(false);
                  setDeleteProjectId(null);
                }}
                className="px-4 py-2 text-gray-600 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => deleteProjectId && handleDeleteProject(deleteProjectId)}
                className="px-4 py-2 text-white bg-red-600 rounded-lg hover:bg-red-700 transition-colors"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Projects Grid */}
      {projects.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {projects.map((project) => (
            <div key={project.id} className="card hover:shadow-lg transition-shadow">
              <div className="card-body">
                {/* Project Header */}
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center">
                    <FolderIcon className="h-8 w-8 text-primary-600 mr-3" />
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900">
                        <Link 
                          to={`/projects/${project.id}`}
                          className="hover:text-primary-600 transition-colors"
                        >
                          {project.name}
                        </Link>
                      </h3>
                      <span className={`badge ${getStatusColor(project.status)}`}>
                        {project.status}
                      </span>
                    </div>
                  </div>
                  {/* Action Buttons - Only show for authorized users */}
                  <div className="flex space-x-1">
                    {canEditProject(project) && (
                      <Link
                        to={`/projects/${project.id}/edit`}
                        className="p-2 text-gray-400 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-colors"
                        title="Edit Project"
                      >
                        <PencilIcon className="h-5 w-5" />
                      </Link>
                    )}
                    {canDeleteProject(project) && (
                      <button
                        onClick={() => openDeleteConfirm(project.id)}
                        className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        title="Delete Project"
                      >
                        <TrashIcon className="h-5 w-5" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Project Description */}
                {project.description && (
                  <p className="text-gray-600 text-sm mb-4 line-clamp-2">
                    {project.description}
                  </p>
                )}

                {/* Project Stats */}
                <div className="grid grid-cols-2 gap-4 mb-4">
                  <div className="flex items-center text-sm text-gray-600">
                    <UserGroupIcon className="h-4 w-4 mr-2" />
                    <span>{getProjectCount(project, 'tasks')} tasks</span>
                  </div>
                  <div className="flex items-center text-sm text-gray-600">
                    <CheckCircleIcon className="h-4 w-4 mr-2" />
                    <span>{getProjectCount(project, 'milestones')} milestones</span>
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="mb-4">
                  <div className="flex justify-between text-sm text-gray-600 mb-1">
                    <span>Progress</span>
                    <span>{getProgressPercentage(project)}%</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div
                      className="bg-primary-600 h-2 rounded-full transition-all duration-300"
                      style={{ width: `${getProgressPercentage(project)}%` }}
                    ></div>
                  </div>
                </div>

                {/* Project Timeline */}
                <div className="space-y-2 text-sm text-gray-600">
                  <div className="flex items-center">
                    <CalendarIcon className="h-4 w-4 mr-2" />
                    <span>
                      {format(new Date(project.startDate), 'MMM dd, yyyy')} - 
                      {project.endDate ? format(new Date(project.endDate), ' MMM dd, yyyy') : ' Ongoing'}
                    </span>
                  </div>
                </div>

                {/* Project Members */}
                {project.members && project.members.length > 0 && (
                  <div className="mt-4 pt-4 border-t border-gray-200">
                    <div className="flex items-center text-sm text-gray-600 mb-2">
                      <UserGroupIcon className="h-4 w-4 mr-2" />
                      <span>Team ({project.members.length})</span>
                    </div>
                    <div className="flex -space-x-2">
                      {project.members.slice(0, 5).map((member: any) => (
                        <div
                          key={member.userId}
                          className="w-8 h-8 rounded-full bg-primary-100 border-2 border-white flex items-center justify-center text-xs font-medium text-primary-600"
                          title={`${member.user.firstName} ${member.user.lastName}`}
                        >
                          {member.user.firstName.charAt(0)}{member.user.lastName.charAt(0)}
                        </div>
                      ))}
                      {project.members.length > 5 && (
                        <div className="w-8 h-8 rounded-full bg-gray-100 border-2 border-white flex items-center justify-center text-xs font-medium text-gray-600">
                          +{project.members.length - 5}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-12">
          <FolderIcon className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No projects yet</h3>
          <p className="text-gray-600 mb-6">Get started by creating your first project</p>
          <Link to="/projects/create" className="btn btn-primary">
            <PlusIcon className="h-5 w-5 mr-2" />
            Create Your First Project
          </Link>
        </div>
      )}
    </div>
  );
};

export default Projects; 