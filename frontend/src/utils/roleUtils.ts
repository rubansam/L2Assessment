import { User } from '../types';

export const ROLES = {
  ADMIN: 'ADMIN',
  MANAGER: 'MANAGER',
  MEMBER: 'MEMBER'
} as const;

export type UserRole = typeof ROLES[keyof typeof ROLES];

export const hasRole = (user: User | null, requiredRoles: UserRole[]): boolean => {
  if (!user) return false;
  return requiredRoles.includes(user.role as UserRole);
};

export const isAdmin = (user: User | null): boolean => {
  return hasRole(user, [ROLES.ADMIN]);
};

export const isManager = (user: User | null): boolean => {
  return hasRole(user, [ROLES.MANAGER]);
};

export const isMember = (user: User | null): boolean => {
  return hasRole(user, [ROLES.MEMBER]);
};

export const canManageUsers = (user: User | null): boolean => {
  return hasRole(user, [ROLES.ADMIN]);
};

export const canManageRoles = (user: User | null): boolean => {
  return hasRole(user, [ROLES.ADMIN]);
};

export const canViewMembers = (user: User | null): boolean => {
  return hasRole(user, [ROLES.ADMIN]);
};

export const canViewRoles = (user: User | null): boolean => {
  return hasRole(user, [ROLES.ADMIN]);
};

export const canManageProjects = (user: User | null): boolean => {
  return hasRole(user, [ROLES.ADMIN, ROLES.MANAGER]);
};

export const canViewAllData = (user: User | null): boolean => {
  return hasRole(user, [ROLES.ADMIN]);
};

export const canCreateProjects = (user: User | null): boolean => {
  return hasRole(user, [ROLES.ADMIN, ROLES.MANAGER]);
};

export const canEditProjects = (user: User | null): boolean => {
  return hasRole(user, [ROLES.ADMIN, ROLES.MANAGER]);
};

export const canDeleteProjects = (user: User | null): boolean => {
  return hasRole(user, [ROLES.ADMIN]);
};

export const canManageTasks = (user: User | null): boolean => {
  return hasRole(user, [ROLES.ADMIN, ROLES.MANAGER]);
};

export const canViewTasks = (user: User | null): boolean => {
  return hasRole(user, [ROLES.ADMIN, ROLES.MANAGER, ROLES.MEMBER]);
};

export const canCreateTasks = (user: User | null): boolean => {
  return hasRole(user, [ROLES.ADMIN, ROLES.MANAGER]);
};

export const canEditTasks = (user: User | null): boolean => {
  return hasRole(user, [ROLES.ADMIN, ROLES.MANAGER]);
};

export const canDeleteTasks = (user: User | null): boolean => {
  return hasRole(user, [ROLES.ADMIN, ROLES.MANAGER]);
};

export const canViewTimeTracking = (user: User | null): boolean => {
  return hasRole(user, [ROLES.ADMIN, ROLES.MANAGER, ROLES.MEMBER]);
};

export const canCreateTimeEntries = (user: User | null): boolean => {
  return hasRole(user, [ROLES.ADMIN, ROLES.MANAGER, ROLES.MEMBER]);
};

export const canViewAnalytics = (user: User | null): boolean => {
  return hasRole(user, [ROLES.ADMIN]);
};

export const canManageSettings = (user: User | null): boolean => {
  return hasRole(user, [ROLES.ADMIN]);
}; 