import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useAppDispatch, useAppSelector } from '../store/hooks.ts';
import { getProjectRequest, updateProjectRequest } from '../store/slices/projectSlice.ts';
import { User, ProjectMember } from '../types/index.ts';
import { usersApi, projectsApi } from '../services/api.ts';
import {
  ArrowLeftIcon,
  PencilIcon,
  UserGroupIcon,
  CalendarIcon,
  CheckCircleIcon,
  PlusIcon,
  XMarkIcon,
  TrashIcon,
} from '@heroicons/react/24/outline';

const editProjectSchema = z.object({
  name: z.string().min(1, 'Project name is required'),
  description: z.string().optional(),
  status: z.enum(['ACTIVE', 'COMPLETED', 'ON_HOLD', 'CANCELLED']).optional(),
  startDate: z.string().min(1, 'Start date is required'),
  endDate: z.string().optional(),
});

type EditProjectFormData = z.infer<typeof editProjectSchema>;

const EditProject: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const { currentProject, projects, loading, error } = useAppSelector(state => state.projects);
  const { user } = useAppSelector(state => state.auth);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // Member management state
  const [availableUsers, setAvailableUsers] = useState<User[]>([]);
  const [selectedUsers, setSelectedUsers] = useState<string[]>([]);
  const [showUserModal, setShowUserModal] = useState(false);
  const [memberLoading, setMemberLoading] = useState(false);

  // Get project from either currentProject or projects array
  const project = currentProject || projects.find(p => p.id === id);

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
  } = useForm<EditProjectFormData>({
    resolver: zodResolver(editProjectSchema),
  });

  useEffect(() => {
    if (id) {
      dispatch(getProjectRequest(id));
    }
  }, [dispatch, id]);

  useEffect(() => {
    if (project) {
      setValue('name', project.name);
      setValue('description', project.description || '');
      setValue('status', project.status);
      setValue('startDate', project.startDate.split('T')[0]);
      setValue('endDate', project.endDate ? project.endDate.split('T')[0] : '');
    }
  }, [project, setValue]);

  // Check if user can edit this project
  const canEditProject = () => {
    if (!user || !project) return false;
    
    // ADMIN and MANAGER can edit any project
    if (['ADMIN', 'MANAGER'].includes(user.role)) {
      return true;
    }
    
    // Check if user is project OWNER or MANAGER
    const userMember = project.members?.find((member: any) => member.userId === user.id);
    return userMember && ['OWNER', 'MANAGER'].includes(userMember.role);
  };

  // Load available users for member selection
  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const response = await usersApi.getAll();
        if (response.data.data) {
          setAvailableUsers(response.data.data.users);
        }
      } catch (error) {
        console.error('Failed to fetch users:', error);
      }
    };
    fetchUsers();
  }, []);

  // Member management functions
  const handleUserToggle = (userId: string) => {
    setSelectedUsers(prev => 
      prev.includes(userId) 
        ? prev.filter(id => id !== userId)
        : [...prev, userId]
    );
  };

  const addMembers = async () => {
    if (!id || selectedUsers.length === 0) return;
    
    setMemberLoading(true);
    try {
      for (const userId of selectedUsers) {
        await projectsApi.addMember(id, { userId, role: 'MEMBER' });
      }
      
      // Refresh project data
      dispatch(getProjectRequest(id));
      setSelectedUsers([]);
      setShowUserModal(false);
    } catch (error) {
      console.error('Failed to add members:', error);
    } finally {
      setMemberLoading(false);
    }
  };

  const removeMember = async (userId: string) => {
    if (!id) return;
    
    try {
      await projectsApi.removeMember(id, userId);
      // Refresh project data
      dispatch(getProjectRequest(id));
    } catch (error) {
      console.error('Failed to remove member:', error);
    }
  };

  const getRoleColor = (role: string) => {
    switch (role) {
      case 'OWNER': return 'bg-red-100 text-red-800';
      case 'MANAGER': return 'bg-blue-100 text-blue-800';
      case 'MEMBER': return 'bg-green-100 text-green-800';
      case 'VIEWER': return 'bg-gray-100 text-gray-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const onSubmit = async (data: EditProjectFormData) => {
    if (!id) {
      console.error('No project ID found');
      return;
    }
    setIsSubmitting(true);
    
    try {
      dispatch(updateProjectRequest({ id, data }));
    } catch (error) {
      console.error('Failed to dispatch update request:', error);
      setIsSubmitting(false);
    }
  };

  // Watch for update success/failure
  useEffect(() => {
    if (isSubmitting && !loading && !error) {
      navigate(`/projects/${id}`);
    }
  }, [loading, error, isSubmitting, id, navigate]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="loading-spinner"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-12">
        <h3 className="text-lg font-medium text-gray-900 mb-2">Error</h3>
        <p className="text-gray-600">{error}</p>
        <button
          onClick={() => navigate('/projects')}
          className="btn btn-primary mt-4"
        >
          Back to Projects
        </button>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="text-center py-12">
        <h3 className="text-lg font-medium text-gray-900 mb-2">Project not found</h3>
        <p className="text-gray-600">The project you're looking for doesn't exist.</p>
        <button
          onClick={() => navigate('/projects')}
          className="btn btn-primary mt-4"
        >
          Back to Projects
        </button>
      </div>
    );
  }

  if (!canEditProject()) {
    return (
      <div className="text-center py-12">
        <PencilIcon className="h-12 w-12 text-gray-400 mx-auto mb-4" />
        <h3 className="text-lg font-medium text-gray-900 mb-2">Access Denied</h3>
        <p className="text-gray-600">You don't have permission to edit this project.</p>
        <button
          onClick={() => navigate(`/projects/${id}`)}
          className="btn btn-primary mt-4"
        >
          Back to Project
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
            onClick={() => navigate(`/projects/${id}`)}
            className="mr-4 p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <ArrowLeftIcon className="h-5 w-5" />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Edit Project</h1>
            <p className="text-gray-600">Update project details and settings</p>
          </div>
        </div>
      </div>

      {/* Error Display */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <p className="text-red-600">{error}</p>
        </div>
      )}

      {/* Edit Form */}
      <div className="card">
        <div className="card-body">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            {/* Project Name */}
            <div>
              <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-1">
                Project Name *
              </label>
              <input
                {...register('name')}
                type="text"
                id="name"
                className="form-input w-full"
                placeholder="Enter project name"
              />
              {errors.name && (
                <p className="mt-1 text-sm text-red-600">{errors.name.message}</p>
              )}
            </div>

            {/* Project Description */}
            <div>
              <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-1">
                Description
              </label>
              <textarea
                {...register('description')}
                id="description"
                rows={3}
                className="form-textarea w-full"
                placeholder="Enter project description"
              />
              {errors.description && (
                <p className="mt-1 text-sm text-red-600">{errors.description.message}</p>
              )}
            </div>

            {/* Project Status */}
            <div>
              <label htmlFor="status" className="block text-sm font-medium text-gray-700 mb-1">
                Status
              </label>
              <select
                {...register('status')}
                id="status"
                className="form-select w-full"
              >
                <option value="ACTIVE">Active</option>
                <option value="COMPLETED">Completed</option>
                <option value="ON_HOLD">On Hold</option>
                <option value="CANCELLED">Cancelled</option>
              </select>
              {errors.status && (
                <p className="mt-1 text-sm text-red-600">{errors.status.message}</p>
              )}
            </div>

            {/* Project Timeline */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label htmlFor="startDate" className="block text-sm font-medium text-gray-700 mb-1">
                  Start Date *
                </label>
                <input
                  {...register('startDate')}
                  type="date"
                  id="startDate"
                  className="form-input w-full"
                />
                {errors.startDate && (
                  <p className="mt-1 text-sm text-red-600">{errors.startDate.message}</p>
                )}
              </div>

              <div>
                <label htmlFor="endDate" className="block text-sm font-medium text-gray-700 mb-1">
                  End Date
                </label>
                <input
                  {...register('endDate')}
                  type="date"
                  id="endDate"
                  className="form-input w-full"
                />
                {errors.endDate && (
                  <p className="mt-1 text-sm text-red-600">{errors.endDate.message}</p>
                )}
              </div>
            </div>

            {/* Team Members Management */}
            <div className="border-t border-gray-200 pt-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-lg font-medium text-gray-900">Team Members</h3>
                  <p className="text-sm text-gray-600">Manage project team members</p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowUserModal(true)}
                  className="btn btn-primary"
                  disabled={memberLoading}
                >
                  <PlusIcon className="h-4 w-4 mr-2" />
                  Add Members
                </button>
              </div>

              {/* Current Members */}
              <div className="space-y-3">
                {project?.members && project.members.length > 0 ? (
                  project.members.map((member: ProjectMember) => (
                    <div key={member.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <div className="flex items-center space-x-3">
                        <div className="flex-shrink-0">
                          {member.user.avatar ? (
                            <img
                              className="h-8 w-8 rounded-full"
                              src={member.user.avatar}
                              alt={`${member.user.firstName} ${member.user.lastName}`}
                            />
                          ) : (
                            <div className="h-8 w-8 rounded-full bg-gray-300 flex items-center justify-center">
                              <span className="text-sm font-medium text-gray-700">
                                {member.user.firstName.charAt(0)}{member.user.lastName.charAt(0)}
                              </span>
                            </div>
                          )}
                        </div>
                        <div>
                          <div className="font-medium text-gray-900">
                            {member.user.firstName} {member.user.lastName}
                          </div>
                          <div className="text-sm text-gray-600">{member.user.email}</div>
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        <span className={`px-2 py-1 text-xs font-medium rounded-full ${getRoleColor(member.role)}`}>
                          {member.role}
                        </span>
                        {member.userId !== user?.id && (
                          <button
                            type="button"
                            onClick={() => removeMember(member.userId)}
                            className="text-red-600 hover:text-red-800 p-1"
                            title="Remove member"
                          >
                            <TrashIcon className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-gray-500 text-center py-4">No team members yet</p>
                )}
              </div>
            </div>

            {/* Submit Buttons */}
            <div className="flex justify-end space-x-3 pt-6 border-t border-gray-200">
              <button
                type="button"
                onClick={() => navigate(`/projects/${id}`)}
                className="btn btn-secondary"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="btn btn-primary"
              >
                {isSubmitting ? (
                  <>
                    <div className="loading-spinner mr-2"></div>
                    Updating...
                  </>
                ) : (
                  <>
                    <PencilIcon className="h-4 w-4 mr-2" />
                    Update Project
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* User Selection Modal */}
      {showUserModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md max-h-96 overflow-y-auto">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Add Team Members</h3>
            <p className="text-sm text-gray-600 mb-4">
              Select users to add as project members. They will be added with MEMBER role.
            </p>
            
            {/* Filter out users who are already members */}
            <div className="space-y-3">
              {availableUsers
                .filter(user => !project?.members?.some(member => member.userId === user.id))
                .map((user) => (
                  <label key={user.id} className="flex items-center space-x-3 p-3 border border-gray-200 rounded-lg hover:border-gray-300 transition-colors cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selectedUsers.includes(user.id)}
                      onChange={() => handleUserToggle(user.id)}
                      className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                    />
                    <div className="flex-1">
                      <div className="font-medium text-gray-900">
                        {user.firstName} {user.lastName}
                      </div>
                      <div className="text-sm text-gray-600">{user.email}</div>
                    </div>
                  </label>
                ))}
            </div>
            
            {availableUsers.filter(user => !project?.members?.some(member => member.userId === user.id)).length === 0 && (
              <p className="text-gray-500 text-center py-4">All available users are already project members</p>
            )}
            
            <div className="mt-6 flex justify-end space-x-3">
              <button
                onClick={() => {
                  setShowUserModal(false);
                  setSelectedUsers([]);
                }}
                className="btn btn-secondary"
              >
                Cancel
              </button>
              <button
                onClick={addMembers}
                disabled={selectedUsers.length === 0 || memberLoading}
                className="btn btn-primary"
              >
                {memberLoading ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    Adding...
                  </>
                ) : (
                  `Add ${selectedUsers.length} Member${selectedUsers.length !== 1 ? 's' : ''}`
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default EditProject; 