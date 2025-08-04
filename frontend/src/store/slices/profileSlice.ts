import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { User, UserStats, UpdateProfileData, ChangePasswordData } from '../../types';

interface ProfileState {
  user: User | null;
  stats: UserStats | null;
  loading: boolean;
  error: string | null;
}

const initialState: ProfileState = {
  user: null,
  stats: null,
  loading: false,
  error: null,
};

const profileSlice = createSlice({
  name: 'profile',
  initialState,
  reducers: {
    // Get profile
    getProfileRequest: (state) => {
      state.loading = true;
      state.error = null;
    },
    getProfileSuccess: (state, action: PayloadAction<User>) => {
      state.loading = false;
      state.user = action.payload;
      state.error = null;
    },
    getProfileFailure: (state, action: PayloadAction<string>) => {
      state.loading = false;
      state.error = action.payload;
    },

    // Update profile
    updateProfileRequest: (state, action: PayloadAction<UpdateProfileData>) => {
      state.loading = true;
      state.error = null;
    },
    updateProfileSuccess: (state, action: PayloadAction<User>) => {
      state.loading = false;
      state.user = action.payload;
      state.error = null;
    },
    updateProfileFailure: (state, action: PayloadAction<string>) => {
      state.loading = false;
      state.error = action.payload;
    },

    // Change password
    changePasswordRequest: (state, action: PayloadAction<ChangePasswordData>) => {
      state.loading = true;
      state.error = null;
    },
    changePasswordSuccess: (state, action: PayloadAction<User>) => {
      state.loading = false;
      state.user = action.payload;
      state.error = null;
    },
    changePasswordFailure: (state, action: PayloadAction<string>) => {
      state.loading = false;
      state.error = action.payload;
    },

    // Get user stats
    getUserStatsRequest: (state) => {
      state.loading = true;
      state.error = null;
    },
    getUserStatsSuccess: (state, action: PayloadAction<UserStats>) => {
      state.loading = false;
      state.stats = action.payload;
      state.error = null;
    },
    getUserStatsFailure: (state, action: PayloadAction<string>) => {
      state.loading = false;
      state.error = action.payload;
    },

    // Clear error
    clearError: (state) => {
      state.error = null;
    },

    // Reset state
    resetProfile: (state) => {
      state.user = null;
      state.stats = null;
      state.loading = false;
      state.error = null;
    },
  },
});

export const {
  getProfileRequest,
  getProfileSuccess,
  getProfileFailure,
  updateProfileRequest,
  updateProfileSuccess,
  updateProfileFailure,
  changePasswordRequest,
  changePasswordSuccess,
  changePasswordFailure,
  getUserStatsRequest,
  getUserStatsSuccess,
  getUserStatsFailure,
  clearError,
  resetProfile,
} = profileSlice.actions;

export default profileSlice.reducer; 