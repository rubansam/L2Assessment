import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { User } from '../../types/index.ts';

interface UserState {
  // Profile state
  profile: User | null;
  profileLoading: boolean;
  profileError: string | null;
  
  // Members state
  members: User[];
  membersLoading: boolean;
  membersError: string | null;
  
  // Member management state
  selectedMember: User | null;
  memberLoading: boolean;
  memberError: string | null;
  
  // Stats state
  stats: any;
  statsLoading: boolean;
  statsError: string | null;
}

const initialState: UserState = {
  profile: null,
  profileLoading: false,
  profileError: null,
  
  members: [],
  membersLoading: false,
  membersError: null,
  
  selectedMember: null,
  memberLoading: false,
  memberError: null,
  
  stats: null,
  statsLoading: false,
  statsError: null
};

const userSlice = createSlice({
  name: 'user',
  initialState,
  reducers: {
    // Profile actions
    getProfileRequest: (state) => {
      state.profileLoading = true;
      state.profileError = null;
    },
    getProfileSuccess: (state, action: PayloadAction<User>) => {
      state.profile = action.payload;
      state.profileLoading = false;
    },
    getProfileFailure: (state, action: PayloadAction<string>) => {
      state.profileError = action.payload;
      state.profileLoading = false;
    },
    updateProfileRequest: (state) => {
      state.profileLoading = true;
      state.profileError = null;
    },
    updateProfileSuccess: (state, action: PayloadAction<User>) => {
      state.profile = action.payload;
      state.profileLoading = false;
    },
    updateProfileFailure: (state, action: PayloadAction<string>) => {
      state.profileError = action.payload;
      state.profileLoading = false;
    },
    
    // Members actions
    getMembersRequest: (state) => {
      state.membersLoading = true;
      state.membersError = null;
    },
    getMembersSuccess: (state, action: PayloadAction<User[]>) => {
      state.members = action.payload;
      state.membersLoading = false;
    },
    getMembersFailure: (state, action: PayloadAction<string>) => {
      state.membersError = action.payload;
      state.membersLoading = false;
    },
    
    // Member management actions
    getMemberRequest: (state, action: PayloadAction<string>) => {
      state.memberLoading = true;
      state.memberError = null;
    },
    getMemberSuccess: (state, action: PayloadAction<User>) => {
      state.selectedMember = action.payload;
      state.memberLoading = false;
    },
    getMemberFailure: (state, action: PayloadAction<string>) => {
      state.memberError = action.payload;
      state.memberLoading = false;
    },
    createMemberRequest: (state, action: PayloadAction<any>) => {
      state.memberLoading = true;
      state.memberError = null;
    },
    createMemberSuccess: (state, action: PayloadAction<User>) => {
      state.members.push(action.payload);
      state.memberLoading = false;
    },
    createMemberFailure: (state, action: PayloadAction<string>) => {
      state.memberError = action.payload;
      state.memberLoading = false;
    },
    updateMemberRequest: (state, action: PayloadAction<{ id: string; data: any }>) => {
      state.memberLoading = true;
      state.memberError = null;
    },
    updateMemberSuccess: (state, action: PayloadAction<User>) => {
      const index = state.members.findIndex(member => member.id === action.payload.id);
      if (index !== -1) {
        state.members[index] = action.payload;
      }
      if (state.selectedMember?.id === action.payload.id) {
        state.selectedMember = action.payload;
      }
      state.memberLoading = false;
    },
    updateMemberFailure: (state, action: PayloadAction<string>) => {
      state.memberError = action.payload;
      state.memberLoading = false;
    },
    deleteMemberRequest: (state, action: PayloadAction<string>) => {
      state.memberLoading = true;
      state.memberError = null;
    },
    deleteMemberSuccess: (state, action: PayloadAction<string>) => {
      state.members = state.members.filter(member => member.id !== action.payload);
      if (state.selectedMember?.id === action.payload) {
        state.selectedMember = null;
      }
      state.memberLoading = false;
    },
    deleteMemberFailure: (state, action: PayloadAction<string>) => {
      state.memberError = action.payload;
      state.memberLoading = false;
    },
    
    // Stats actions
    getStatsRequest: (state) => {
      state.statsLoading = true;
      state.statsError = null;
    },
    getStatsSuccess: (state, action: PayloadAction<any>) => {
      state.stats = action.payload;
      state.statsLoading = false;
    },
    getStatsFailure: (state, action: PayloadAction<string>) => {
      state.statsError = action.payload;
      state.statsLoading = false;
    },
    
    // Clear errors
    clearUserErrors: (state) => {
      state.profileError = null;
      state.membersError = null;
      state.memberError = null;
      state.statsError = null;
    }
  }
});

export const {
  // Profile actions
  getProfileRequest, getProfileSuccess, getProfileFailure,
  updateProfileRequest, updateProfileSuccess, updateProfileFailure,
  
  // Members actions
  getMembersRequest, getMembersSuccess, getMembersFailure,
  
  // Member management actions
  getMemberRequest, getMemberSuccess, getMemberFailure,
  createMemberRequest, createMemberSuccess, createMemberFailure,
  updateMemberRequest, updateMemberSuccess, updateMemberFailure,
  deleteMemberRequest, deleteMemberSuccess, deleteMemberFailure,
  
  // Stats actions
  getStatsRequest, getStatsSuccess, getStatsFailure,
  
  // Utility actions
  clearUserErrors
} = userSlice.actions;

export default userSlice.reducer; 