import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { useAppDispatch, useAppSelector } from '../store/hooks.ts';
import { User, LoginCredentials, RegisterData } from '../types/index.ts';
import { authApi, profileApi } from '../services/api.ts';
import {
  loginRequest, loginSuccess, loginFailure,
  registerRequest, registerSuccess, registerFailure,
  logout as logoutAction,
  getProfileRequest, getProfileSuccess, getProfileFailure,
  updateProfileRequest, updateProfileSuccess, updateProfileFailure
} from '../store/slices/authSlice.ts';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  error: string | null;
  login: (credentials: LoginCredentials) => Promise<void>;
  register: (data: RegisterData) => Promise<void>;
  logout: () => void;
  updateProfile: (data: Partial<User>) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

interface AuthProviderProps {
  children: React.ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const dispatch = useAppDispatch();
  const { user, loading, isAuthenticated, error } = useAppSelector(state => state.auth);



  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    try {
      const token = localStorage.getItem('token');
      
      if (token) {
        dispatch(getProfileRequest());
        const response = await profileApi.getProfile();
        
        if (response.data.data) {
          dispatch(getProfileSuccess(response.data.data.user));
        } else {
          dispatch(getProfileFailure('Failed to get profile'));
        }
      }
    } catch (error: any) {
      console.error('Auth check failed:', error);
      // Don't redirect to login for auth check failures, just clear the token
      if (error.response?.status === 401) {
        localStorage.removeItem('token');
        dispatch(getProfileFailure('Token expired'));
      } else {
        dispatch(getProfileFailure('Auth check failed'));
      }
    }
  };

  const login = async (credentials: LoginCredentials) => {
    try {
      dispatch(loginRequest(credentials));
      const response = await authApi.login(credentials);
      if (response.data.data) {
        const { user, token } = response.data.data;
        dispatch(loginSuccess({ user, token }));
      } else {
        dispatch(loginFailure('Login failed'));
        throw new Error('Login failed');
      }
    } catch (error: any) {
      console.error('Login failed:', error);
      const errorMessage = error.response?.data?.message || error.message || 'Login failed';
      dispatch(loginFailure(errorMessage));
      throw error; // Re-throw so the component can handle it
    }
  };

  const register = async (data: RegisterData) => {
    try {
      dispatch(registerRequest(data));
      const response = await authApi.register(data);
      if (response.data.data) {
        const { user, token } = response.data.data;
        dispatch(registerSuccess({ user, token }));
      } else {
        dispatch(registerFailure('Registration failed'));
        throw new Error('Registration failed');
      }
    } catch (error: any) {
      console.error('Registration failed:', error);
      const errorMessage = error.response?.data?.message || error.message || 'Registration failed';
      dispatch(registerFailure(errorMessage));
      throw error; // Re-throw so the component can handle it
    }
  };

  const logout = () => {
    dispatch(logoutAction());
  };

  const updateProfile = async (data: Partial<User>) => {
    try {
      dispatch(updateProfileRequest(data));
      const response = await profileApi.updateProfile(data);
      if (response.data.data) {
        dispatch(updateProfileSuccess(response.data.data.user));
      } else {
        dispatch(updateProfileFailure('Profile update failed'));
      }
    } catch (error: any) {
      console.error('Profile update failed:', error);
      const errorMessage = error.response?.data?.message || 'Profile update failed';
      dispatch(updateProfileFailure(errorMessage));
      throw error;
    }
  };

  const value: AuthContextType = {
    user,
    loading,
    error,
    login,
    register,
    logout,
    updateProfile,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}; 