import { call, put, takeLatest } from 'redux-saga/effects';
import { usersApi } from '../../services/api.ts';
import {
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
} from '../slices/userSlice.ts';

// Profile sagas
function* getProfileSaga() {
  try {
    const response = yield call(usersApi.getProfile);
    if (response.data.data) {
      yield put(getProfileSuccess(response.data.data.user));
    } else {
      yield put(getProfileFailure('Failed to fetch profile'));
    }
  } catch (error: any) {
    const errorMessage = error.response?.data?.message || 'Failed to fetch profile';
    yield put(getProfileFailure(errorMessage));
  }
}

function* updateProfileSaga(action: ReturnType<typeof updateProfileRequest>) {
  try {
    const response = yield call(usersApi.updateProfile, action.payload);
    if (response.data.data) {
      yield put(updateProfileSuccess(response.data.data.user));
    } else {
      yield put(updateProfileFailure('Failed to update profile'));
    }
  } catch (error: any) {
    const errorMessage = error.response?.data?.message || 'Failed to update profile';
    yield put(updateProfileFailure(errorMessage));
  }
}

// Members sagas
function* getMembersSaga(action: ReturnType<typeof getMembersRequest>) {
  try {
    const response = yield call(usersApi.getMembers, action.payload);
    if (response.data.data) {
      yield put(getMembersSuccess(response.data.data.users));
    } else {
      yield put(getMembersFailure('Failed to fetch members'));
    }
  } catch (error: any) {
    const errorMessage = error.response?.data?.message || 'Failed to fetch members';
    yield put(getMembersFailure(errorMessage));
  }
}

// Member management sagas
function* getMemberSaga(action: ReturnType<typeof getMemberRequest>) {
  try {
    const response = yield call(usersApi.getMember, action.payload);
    if (response.data.data) {
      yield put(getMemberSuccess(response.data.data.user));
    } else {
      yield put(getMemberFailure('Failed to fetch member'));
    }
  } catch (error: any) {
    const errorMessage = error.response?.data?.message || 'Failed to fetch member';
    yield put(getMemberFailure(errorMessage));
  }
}

function* createMemberSaga(action: ReturnType<typeof createMemberRequest>) {
  try {
    const response = yield call(usersApi.createMember, action.payload);
    if (response.data.data) {
      yield put(createMemberSuccess(response.data.data.user));
    } else {
      yield put(createMemberFailure('Failed to create member'));
    }
  } catch (error: any) {
    const errorMessage = error.response?.data?.message || 'Failed to create member';
    yield put(createMemberFailure(errorMessage));
  }
}

function* updateMemberSaga(action: ReturnType<typeof updateMemberRequest>) {
  try {
    const { id, data } = action.payload;
    const response = yield call(usersApi.updateMember, id, data);
    if (response.data.data) {
      yield put(updateMemberSuccess(response.data.data.user));
    } else {
      yield put(updateMemberFailure('Failed to update member'));
    }
  } catch (error: any) {
    const errorMessage = error.response?.data?.message || 'Failed to update member';
    yield put(updateMemberFailure(errorMessage));
  }
}

function* deleteMemberSaga(action: ReturnType<typeof deleteMemberRequest>) {
  try {
    yield call(usersApi.deleteMember, action.payload);
    yield put(deleteMemberSuccess(action.payload));
  } catch (error: any) {
    const errorMessage = error.response?.data?.message || 'Failed to delete member';
    yield put(deleteMemberFailure(errorMessage));
  }
}

// Stats sagas
function* getStatsSaga() {
  try {
    const response = yield call(usersApi.getStats);
    if (response.data.data) {
      yield put(getStatsSuccess(response.data.data.stats));
    } else {
      yield put(getStatsFailure('Failed to fetch stats'));
    }
  } catch (error: any) {
    const errorMessage = error.response?.data?.message || 'Failed to fetch stats';
    yield put(getStatsFailure(errorMessage));
  }
}

export function* userSaga() {
  // Profile sagas
  yield takeLatest(getProfileRequest.type, getProfileSaga);
  yield takeLatest(updateProfileRequest.type, updateProfileSaga);
  
  // Members sagas
  yield takeLatest(getMembersRequest.type, getMembersSaga);
  
  // Member management sagas
  yield takeLatest(getMemberRequest.type, getMemberSaga);
  yield takeLatest(createMemberRequest.type, createMemberSaga);
  yield takeLatest(updateMemberRequest.type, updateMemberSaga);
  yield takeLatest(deleteMemberRequest.type, deleteMemberSaga);
  
  // Stats sagas
  yield takeLatest(getStatsRequest.type, getStatsSaga);
} 