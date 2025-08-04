import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { format } from 'date-fns';
import {
  PlusIcon,
  XMarkIcon,
  CalendarIcon,
  UserGroupIcon,
  FlagIcon,
  CheckCircleIcon,
} from '@heroicons/react/24/outline';
import { useAppDispatch, useAppSelector } from '../store/hooks.ts';
import { createProjectRequest, clearError } from '../store/slices/projectSlice.ts';
import { usersApi } from '../services/api.ts';

// Validation schema
const createProjectSchema = z.object({
  name: z.string().min(1, 'Project name is required').max(100, 'Project name too long'),
  description: z.string().optional(),
  startDate: z.string().min(1, 'Start date is required'),
  endDate: z.string().min(1, 'End date is required'),
  members: z.array(z.object({
    userId: z.string(),
    role: z.enum(['OWNER', 'MANAGER', 'MEMBER', 'VIEWER'])
  })).optional(),
  milestones: z.array(z.object({
    title: z.string().min(1, 'Milestone title is required'),
    description: z.string().optional(),
    dueDate: z.string().min(1, 'Due date is required')
  })).optional()
});

type CreateProjectForm = z.infer<typeof createProjectSchema>;

interface Milestone {
  id: string;
  title: string;
  description: string;
  dueDate: string;
}

interface Member {
  userId: string;
  role: 'OWNER' | 'MANAGER' | 'MEMBER' | 'VIEWER';
}

const CreateProject: React.FC = () => {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const { loading, error, projects } = useAppSelector(state => state.projects);
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [selectedUsers, setSelectedUsers] = useState<string[]>([]);
  const [availableUsers, setAvailableUsers] = useState<any[]>([]);
  const [showSuccess, setShowSuccess] = useState(false);
  const [showUserModal, setShowUserModal] = useState(false);


  const handleUserToggle = (userId: string) => {
    setSelectedUsers(prev => 
      prev.includes(userId) 
        ? prev.filter(id => id !== userId)
        : [...prev, userId]
    );
  };

  const getSelectedUserNames = () => {
    return availableUsers
      .filter(user => selectedUsers.includes(user.id))
      .map(user => `${user.firstName} ${user.lastName}`)
      .join(', ');
  };

  const {
    control,
    handleSubmit,
    formState: { errors },
    watch,
    setValue,
    reset,
  } = useForm<CreateProjectForm>({
    resolver: zodResolver(createProjectSchema),
    defaultValues: {
      name: '',
      description: '',
      startDate: format(new Date(), 'yyyy-MM-dd'),
      endDate: format(new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), 'yyyy-MM-dd'),
      milestones: []
    }
  });

  const startDate = watch('startDate');
  const endDate = watch('endDate');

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

  // Watch for success/error states
  useEffect(() => {
    if (!loading && !error && projects.length > 0) {
      // Check if the latest project was just created
      const latestProject = projects[0];
      if (latestProject && latestProject.name === watch('name')) {
        setShowSuccess(true);
        // Reset form
        reset();
        setMilestones([]);
        setSelectedUsers([]);
        // Navigate to projects page after a short delay
        setTimeout(() => {
          navigate('/projects');
        }, 2000);
      }
    }
  }, [loading, error, projects, watch, reset, navigate]);

  // Clear error on unmount
  useEffect(() => {
    return () => {
      dispatch(clearError());
    };
  }, [dispatch]);

  const addMilestone = () => {
    const newMilestone: Milestone = {
      id: Date.now().toString(),
      title: '',
      description: '',
      dueDate: startDate
    };
    setMilestones([...milestones, newMilestone]);
  };

  const removeMilestone = (id: string) => {
    setMilestones(milestones.filter(m => m.id !== id));
  };

  const updateMilestone = (id: string, field: keyof Milestone, value: string) => {
    setMilestones(milestones.map(m => 
      m.id === id ? { ...m, [field]: value } : m
    ));
  };

  const onSubmit = async (data: CreateProjectForm) => {
    // Validate milestones
    const validMilestones = milestones.filter(m => m.title.trim() !== '');
    
    // Convert selected users to members with default role
    const members = selectedUsers.map(userId => ({
      userId,
      role: 'MEMBER' as const
    }));
    
    const projectData = {
      ...data,
      milestones: validMilestones,
      members: members
    };
    try {
      dispatch(createProjectRequest(projectData));
    } catch (error) {
      console.error('Project creation failed:', error);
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

  return (
    <div className="max-w-4xl mx-auto p-6">
      {/* Success Toast */}
      {showSuccess && (
        <div className="fixed top-4 right-4 bg-green-50 border border-green-200 rounded-lg p-4 shadow-lg z-50">
          <div className="flex items-center">
            <CheckCircleIcon className="h-5 w-5 text-green-600 mr-2" />
            <p className="text-green-800 font-medium">Project created successfully!</p>
          </div>
        </div>
      )}

      {/* Error Toast */}
      {error && (
        <div className="fixed top-4 right-4 bg-red-50 border border-red-200 rounded-lg p-4 shadow-lg z-50">
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <XMarkIcon className="h-5 w-5 text-red-600 mr-2" />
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

      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Create New Project</h1>
        <p className="text-gray-600 mt-2">Set up your project with timeline and milestones</p>
      </div>

      <form onSubmit={handleSubmit((data) => {
        onSubmit(data);
      }, (errors) => {
      })} className="space-y-8">
        {/* Basic Project Information */}
        <div className="card">
          <div className="card-header">
            <h2 className="text-xl font-semibold text-gray-900">Project Information</h2>
          </div>
          <div className="card-body space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Project Name *
              </label>
              <Controller
                name="name"
                control={control}
                render={({ field }) => (
                  <input
                    {...field}
                    type="text"
                    className="form-input w-full"
                    placeholder="Enter project name"
                    disabled={loading}
                  />
                )}
              />
              {errors.name && (
                <p className="text-red-600 text-sm mt-1">{errors.name.message}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Description
              </label>
              <Controller
                name="description"
                control={control}
                render={({ field }) => (
                  <textarea
                    {...field}
                    rows={4}
                    className="form-textarea w-full"
                    placeholder="Describe your project"
                    disabled={loading}
                  />
                )}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Start Date *
                </label>
                <Controller
                  name="startDate"
                  control={control}
                  render={({ field }) => (
                    <input
                      {...field}
                      type="date"
                      className="form-input w-full"
                      disabled={loading}
                    />
                  )}
                />
                {errors.startDate && (
                  <p className="text-red-600 text-sm mt-1">{errors.startDate.message}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  End Date *
                </label>
                <Controller
                  name="endDate"
                  control={control}
                  render={({ field }) => (
                    <input
                      {...field}
                      type="date"
                      min={startDate}
                      className="form-input w-full"
                      disabled={loading}
                    />
                  )}
                />
                {errors.endDate && (
                  <p className="text-red-600 text-sm mt-1">{errors.endDate.message}</p>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Team Members Selection */}
        <div className="card">
          <div className="card-header">
            <h2 className="text-xl font-semibold text-gray-900">Team Members</h2>
            <p className="text-sm text-gray-600">Select team members to add to the project (optional)</p>
          </div>
          <div className="card-body">
            <button
              type="button"
              onClick={() => setShowUserModal(true)}
              className="btn btn-secondary mb-4"
              disabled={loading}
            >
              <UserGroupIcon className="h-4 w-4 mr-2" />
              Select Team Members
            </button>

            {selectedUsers.length > 0 ? (
              <div className="p-4 bg-gray-50 rounded-lg">
                <h4 className="font-medium text-gray-900 mb-3">Selected Members ({selectedUsers.length}):</h4>
                <div className="space-y-2 mb-3">
                  {selectedUsers.map(userId => {
                    const user = availableUsers.find(u => u.id === userId);
                    return user ? (
                      <div key={userId} className="flex items-center justify-between p-2 bg-white rounded border">
                        <div>
                          <div className="font-medium text-gray-900">
                            {user.firstName} {user.lastName}
                          </div>
                          <div className="text-sm text-gray-600">{user.email}</div>
                        </div>
                        <span className={`px-2 py-1 text-xs font-medium rounded-full ${getRoleColor('MEMBER')}`}>
                          MEMBER
                        </span>
                      </div>
                    ) : null;
                  })}
                </div>
                <p className="text-xs text-gray-500">
                  Note: You will be automatically added as the project owner. All selected members will be added with MEMBER role.
                </p>
              </div>
            ) : (
              <div className="p-4 bg-gray-50 rounded-lg">
                <p className="text-sm text-gray-600">
                  No team members selected. You will be automatically added as the project owner.
                </p>
                <p className="text-xs text-gray-500 mt-2">
                  Team members can be added after project creation.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Project Milestones */}
        <div className="card">
          <div className="card-header">
            <h2 className="text-xl font-semibold text-gray-900">Milestones</h2>
            <p className="text-sm text-gray-600">Define key milestones for your project</p>
          </div>
          <div className="card-body">
            <button
              type="button"
              onClick={addMilestone}
              className="btn btn-primary mb-6"
              disabled={loading}
            >
              <PlusIcon className="h-4 w-4 mr-2" />
              Add Milestone
            </button>

            <div className="space-y-4">
              {milestones.map((milestone) => (
                <div key={milestone.id} className="p-4 border border-gray-200 rounded-lg">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center space-x-2">
                      <FlagIcon className="h-5 w-5 text-gray-400" />
                      <h3 className="font-medium text-gray-900">Milestone {milestones.indexOf(milestone) + 1}</h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeMilestone(milestone.id)}
                      className="text-red-600 hover:text-red-800"
                      disabled={loading}
                    >
                      <XMarkIcon className="h-5 w-5" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Title *
                      </label>
                      <input
                        type="text"
                        value={milestone.title}
                        onChange={(e) => updateMilestone(milestone.id, 'title', e.target.value)}
                        className="form-input w-full"
                        placeholder="Milestone title"
                        disabled={loading}
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Due Date *
                      </label>
                      <input
                        type="date"
                        value={milestone.dueDate}
                        onChange={(e) => updateMilestone(milestone.id, 'dueDate', e.target.value)}
                        min={startDate}
                        max={endDate}
                        className="form-input w-full"
                        disabled={loading}
                      />
                    </div>
                  </div>

                  <div className="mt-4">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Description
                    </label>
                    <textarea
                      value={milestone.description}
                      onChange={(e) => updateMilestone(milestone.id, 'description', e.target.value)}
                      rows={2}
                      className="form-textarea w-full"
                      placeholder="Describe this milestone"
                      disabled={loading}
                    />
                  </div>
                </div>
              ))}
            </div>

            {milestones.length === 0 && (
              <p className="text-gray-500 text-center py-4">No milestones added yet</p>
            )}
          </div>
        </div>

        {/* Submit Buttons */}
        <div className="flex justify-end space-x-4">
          <button
            type="button"
            onClick={() => navigate('/projects')}
            className="btn btn-secondary"
            disabled={loading}
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={loading}
            className="btn btn-primary"
          >
            {loading ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                Creating Project...
              </>
            ) : (
              'Create Project'
            )}
          </button>
        </div>
      </form>

      {/* User Selection Modal */}
      {showUserModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md max-h-96 overflow-y-auto">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Select Team Members</h3>
            <p className="text-sm text-gray-600 mb-4">
              Selected members will be added to the project with MEMBER role. You will be automatically added as the project owner.
            </p>
            <div className="space-y-3">
              {availableUsers.map((user) => (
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
            <div className="mt-6 flex justify-end space-x-3">
              <button
                onClick={() => setShowUserModal(false)}
                className="btn btn-secondary"
              >
                Cancel
              </button>
              <button
                onClick={() => setShowUserModal(false)}
                className="btn btn-primary"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CreateProject; 