import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext.tsx';
import { canManageRoles } from '../utils/roleUtils.ts';
import { rolesApi } from '../services/api.ts';
import { CustomRole, CreateRoleData, UpdateRoleData } from '../types';
import {
  PlusIcon,
  XMarkIcon,
  UserGroupIcon,
  ShieldCheckIcon,
  EyeIcon,
  CogIcon,
  ExclamationTriangleIcon,
} from '@heroicons/react/24/outline';

interface User {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  avatar?: string;
  currentRole?: string;
}

const Roles: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [roles, setRoles] = useState<CustomRole[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedRole, setSelectedRole] = useState<CustomRole | null>(null);
  const [showRoleModal, setShowRoleModal] = useState(false);
  const [editingRole, setEditingRole] = useState<CustomRole | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const fetchRoles = async () => {
    try {
      setLoading(true);
      setError('');
      const response = await rolesApi.getAll();
      if (response.data.data?.roles) {
        setRoles(response.data.data.roles);
      }
    } catch (err: any) {
      console.error('Failed to fetch roles:', err);
      setError(err.response?.data?.message || 'Failed to load roles');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (canManageRoles(user)) {
      fetchRoles();
    }
  }, [user]);

  // Check if user has admin access
  if (!canManageRoles(user)) {
    return (
      <div className="max-w-6xl mx-auto p-6">
        <div className="text-center py-12">
          <ExclamationTriangleIcon className="mx-auto h-12 w-12 text-red-400" />
          <h3 className="mt-2 text-sm font-medium text-gray-900">Access Denied</h3>
          <p className="mt-1 text-sm text-gray-500">
            You don't have permission to manage roles. Only administrators can access this page.
          </p>
          <div className="mt-6">
            <button
              onClick={() => navigate('/dashboard')}
              className="btn btn-primary"
            >
              Go to Dashboard
            </button>
          </div>
        </div>
      </div>
    );
  }

  const getRoleColor = (roleName: string) => {
    const role = roles.find(r => r.name === roleName);
    return role?.color || 'bg-gray-100 text-gray-800';
  };

  const getRoleIcon = (roleName: string) => {
    switch (roleName) {
      case 'OWNER':
        return <ShieldCheckIcon className="h-5 w-5" />;
      case 'MANAGER':
        return <CogIcon className="h-5 w-5" />;
      case 'MEMBER':
        return <UserGroupIcon className="h-5 w-5" />;
      case 'VIEWER':
        return <EyeIcon className="h-5 w-5" />;
      default:
        return <UserGroupIcon className="h-5 w-5" />;
    }
  };

  const handleRoleSelect = (role: CustomRole) => {
    setSelectedRole(role);
    // You can emit an event or use a callback to pass the role back to the parent component
    if (window.opener) {
      window.opener.postMessage({ type: 'ROLE_SELECTED', role }, '*');
      window.close();
    }
  };

  const handleEditRole = (role: CustomRole) => {
    setEditingRole(role);
    setShowRoleModal(true);
  };

  const handleSaveRole = async (roleData: CreateRoleData | UpdateRoleData) => {
    try {
      setSubmitting(true);
      setError('');

      if (editingRole) {
        // Update existing role
        const response = await rolesApi.update(editingRole.id, roleData as UpdateRoleData);
        if (response.data.data?.role) {
          setRoles(roles.map(r => r.id === editingRole.id ? response.data.data!.role : r));
        }
      } else {
        // Create new role
        const response = await rolesApi.create(roleData as CreateRoleData);
        if (response.data.data?.role) {
          setRoles([response.data.data.role, ...roles]);
        }
      }

      setShowRoleModal(false);
      setEditingRole(null);
    } catch (err: any) {
      console.error('Failed to save role:', err);
      setError(err.response?.data?.message || 'Failed to save role');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteRole = async (roleId: string) => {
    if (!window.confirm('Are you sure you want to delete this role?')) {
      return;
    }

    try {
      setError('');
      await rolesApi.delete(roleId);
      setRoles(roles.filter(r => r.id !== roleId));
    } catch (err: any) {
      console.error('Failed to delete role:', err);
      setError(err.response?.data?.message || 'Failed to delete role');
    }
  };

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto p-6">
        <div className="text-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600 mx-auto"></div>
          <p className="mt-2 text-sm text-gray-500">Loading roles...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto p-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Role Management</h1>
        <p className="text-gray-600 mt-2">Manage custom roles and permissions (Admin only)</p>
      </div>

      {error && (
        <div className="mb-6 rounded-md bg-red-50 border border-red-200 p-4">
          <div className="flex">
            <div className="flex-shrink-0">
              <ExclamationTriangleIcon className="h-5 w-5 text-red-400" />
            </div>
            <div className="ml-3">
              <p className="text-sm text-red-700">{error}</p>
            </div>
            <div className="ml-auto pl-3">
              <button
                onClick={() => setError('')}
                className="inline-flex rounded-md bg-red-50 p-1.5 text-red-500 hover:bg-red-100"
              >
                <XMarkIcon className="h-5 w-5" />
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="card">
        <div className="card-header">
          <h2 className="text-xl font-semibold text-gray-900">Custom Roles</h2>
          <button
            onClick={() => setShowRoleModal(true)}
            className="btn btn-primary btn-sm"
            disabled={submitting}
          >
            <PlusIcon className="h-4 w-4 mr-2" />
            Add Role
          </button>
        </div>
        <div className="card-body">
          {roles.length === 0 ? (
            <div className="text-center py-12">
              <UserGroupIcon className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-sm font-medium text-gray-900">No custom roles</h3>
              <p className="mt-1 text-sm text-gray-500">
                Get started by creating a new custom role.
              </p>
              <div className="mt-6">
                <button
                  onClick={() => setShowRoleModal(true)}
                  className="btn btn-primary"
                  disabled={submitting}
                >
                  <PlusIcon className="h-4 w-4 mr-2" />
                  Create First Role
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {roles.map((role) => (
                <div
                  key={role.id}
                  className={`p-6 border rounded-xl cursor-pointer transition-all duration-200 hover:shadow-lg hover:scale-105 min-h-[200px] ${
                    selectedRole?.id === role.id
                      ? 'border-primary-500 bg-primary-50 shadow-lg scale-105'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                  onClick={() => handleRoleSelect(role)}
                >
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center space-x-3 flex-1 min-w-0">
                      <div className={`p-3 rounded-xl flex-shrink-0 ${role.color}`}>
                        {getRoleIcon(role.name)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold text-gray-900 text-lg truncate">{role.name}</h3>
                        <p className="text-sm text-gray-600 line-clamp-2 mt-1">{role.description}</p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-1 ml-3 flex-shrink-0">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleEditRole(role);
                        }}
                        className="text-gray-400 hover:text-gray-600 p-2 rounded-lg hover:bg-gray-100 transition-colors"
                        disabled={submitting}
                        title="Edit role"
                      >
                        <CogIcon className="h-4 w-4" />
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteRole(role.id);
                        }}
                        className="text-red-400 hover:text-red-600 p-2 rounded-lg hover:bg-red-50 transition-colors"
                        disabled={submitting}
                        title="Delete role"
                      >
                        <XMarkIcon className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                  
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-gray-500 uppercase tracking-wide">
                        Permissions
                      </span>
                      <span className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded-full">
                        {role.permissions.length}
                      </span>
                    </div>
                                         <div className="flex flex-wrap gap-2">
                       {role.permissions.slice(0, 3).map((permission) => (
                         <span
                           key={permission}
                           className="px-3 py-1 text-xs bg-gray-100 text-gray-700 rounded-full font-medium"
                         >
                           {permission}
                         </span>
                       ))}
                       {role.permissions.length > 3 && (
                         <span className="px-3 py-1 text-xs bg-gray-200 text-gray-600 rounded-full font-medium">
                           +{role.permissions.length - 3} more
                         </span>
                       )}
                     </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Role Modal */}
      {showRoleModal && (
        <RoleModal
          role={editingRole}
          onSave={handleSaveRole}
          onCancel={() => {
            setShowRoleModal(false);
            setEditingRole(null);
          }}
          submitting={submitting}
        />
      )}
    </div>
  );
};

// Role Modal Component
interface RoleModalProps {
  role?: CustomRole | null;
  onSave: (role: CreateRoleData | UpdateRoleData) => void;
  onCancel: () => void;
  submitting: boolean;
}

const RoleModal: React.FC<RoleModalProps> = ({ role, onSave, onCancel, submitting }) => {
  const [formData, setFormData] = useState({
    name: role?.name || '',
    description: role?.description || '',
    permissions: role?.permissions || [],
    color: role?.color || 'bg-gray-100 text-gray-800'
  });

  const availablePermissions = ['read', 'write', 'delete', 'manage_users', 'manage_roles', 'view_analytics', 'manage_projects', 'manage_tasks'];
  const colorOptions = [
    { value: 'bg-red-100 text-red-800', label: 'Red' },
    { value: 'bg-blue-100 text-blue-800', label: 'Blue' },
    { value: 'bg-green-100 text-green-800', label: 'Green' },
    { value: 'bg-yellow-100 text-yellow-800', label: 'Yellow' },
    { value: 'bg-purple-100 text-purple-800', label: 'Purple' },
    { value: 'bg-gray-100 text-gray-800', label: 'Gray' },
  ];

  const handlePermissionToggle = (permission: string) => {
    setFormData(prev => ({
      ...prev,
      permissions: prev.permissions.includes(permission)
        ? prev.permissions.filter(p => p !== permission)
        : [...prev.permissions, permission]
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (formData.permissions.length === 0) {
      alert('Please select at least one permission');
      return;
    }
    onSave(formData);
  };

  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
      <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
        <div className="mt-3">
          <h3 className="text-lg font-medium text-gray-900 mb-4">
            {role ? 'Edit Role' : 'Create New Role'}
          </h3>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Role Name
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                className="form-input w-full"
                placeholder="Enter role name"
                required
                disabled={submitting}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Description
              </label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                className="form-textarea w-full"
                placeholder="Enter role description"
                rows={3}
                required
                disabled={submitting}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Permissions
              </label>
              <div className="space-y-2 max-h-32 overflow-y-auto">
                {availablePermissions.map((permission) => (
                  <label key={permission} className="flex items-center">
                    <input
                      type="checkbox"
                      checked={formData.permissions.includes(permission)}
                      onChange={() => handlePermissionToggle(permission)}
                      className="form-checkbox mr-2"
                      disabled={submitting}
                    />
                    <span className="text-sm text-gray-700 capitalize">{permission}</span>
                  </label>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Color
              </label>
              <select
                value={formData.color}
                onChange={(e) => setFormData(prev => ({ ...prev, color: e.target.value }))}
                className="form-select w-full"
                disabled={submitting}
              >
                {colorOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex justify-end space-x-3 pt-4">
              <button
                type="button"
                onClick={onCancel}
                className="btn btn-secondary"
                disabled={submitting}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={submitting}
              >
                {submitting ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    {role ? 'Updating...' : 'Creating...'}
                  </>
                ) : (
                  role ? 'Update Role' : 'Create Role'
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default Roles; 