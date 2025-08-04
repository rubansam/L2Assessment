import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext.tsx';
import { SocketProvider } from './contexts/SocketContext.tsx';
import SSENotificationProvider from './components/SSENotificationProvider.tsx';
import Layout from './components/Layout.tsx';
import ProtectedRoute from './components/ProtectedRoute.tsx';
import Login from './pages/Login.tsx';
import Register from './pages/Register.tsx';
import Dashboard from './pages/Dashboard.tsx';
import Projects from './pages/Projects.tsx';
import CreateProject from './pages/CreateProject.tsx';
import ProjectDetail from './pages/ProjectDetail.tsx';
import EditProject from './pages/EditProject.tsx';
import Tasks from './pages/Tasks.tsx';
import TaskDetail from './pages/TaskDetail.tsx';
import TimeTracking from './pages/TimeTracking.tsx';
import Profile from './pages/Profile.tsx';
import Roles from './pages/Roles.tsx';
import Members from './pages/Members.tsx';
import Notifications from './pages/Notifications.tsx';
import Analytics from './pages/Analytics.tsx';
import { useRealTime } from './hooks/useRealTime.ts';

// Public Route Component (redirects to dashboard if already logged in)
const PublicRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="loading-spinner"></div>
      </div>
    );
  }

  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
};

const AppRoutes: React.FC = () => {
  const { user, loading } = useAuth();
  
  // Enable real-time updates
  useRealTime();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <Routes>
      {/* Public Routes */}
      <Route path="/login" element={
        <PublicRoute>
          <Login />
        </PublicRoute>
      } />
      <Route path="/register" element={
        <PublicRoute>
          <Register />
        </PublicRoute>
      } />

      {/* Protected Routes */}
      <Route path="/" element={
        <ProtectedRoute>
          <Layout />
        </ProtectedRoute>
      }>
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="projects" element={<Projects />} />
        <Route path="projects/create" element={<CreateProject />} />
        <Route path="projects/:id" element={<ProjectDetail />} />
        <Route path="projects/:id/edit" element={<EditProject />} />
        <Route path="tasks" element={<Tasks />} />
        <Route path="tasks/:id" element={<TaskDetail />} />
        <Route path="time-tracking" element={<TimeTracking />} />
        <Route path="profile" element={<Profile />} />
        
        {/* Admin-only routes */}
        <Route path="roles" element={
          <ProtectedRoute allowedRoles={['ADMIN']}>
            <Roles />
          </ProtectedRoute>
        } />
        <Route path="members" element={
          <ProtectedRoute allowedRoles={['ADMIN', 'MANAGER']}>
            <Members />
          </ProtectedRoute>
        } />
        <Route path="analytics" element={
          <ProtectedRoute allowedRoles={['ADMIN', 'MANAGER']}>
            <Analytics />
          </ProtectedRoute>
        } />
        <Route path="notifications" element={
          <ProtectedRoute>
            <Notifications />
          </ProtectedRoute>
        } />
      </Route>

      {/* Catch all route */}
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
};

const App: React.FC = () => {
  return (
    <AuthProvider>
      <SocketProvider>
        <SSENotificationProvider>
          <AppRoutes />
        </SSENotificationProvider>
      </SocketProvider>
    </AuthProvider>
  );
};

export default App; 