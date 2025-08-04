import { call, put, takeLatest } from 'redux-saga/effects';
import { profileApi } from '../../services/api.ts';
import {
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
} from '../slices/profileSlice.ts';

// Get profile saga
function* getProfileSaga() {
  try {
    const response = yield call(profileApi.getProfile);
    yield put(getProfileSuccess(response.data.data.user));
  } catch (error: any) {
    const errorMessage = error.response?.data?.message || 'Failed to fetch profile';
    yield put(getProfileFailure(errorMessage));
  }
}

// Update profile saga
function* updateProfileSaga(action: ReturnType<typeof updateProfileRequest>) {
  try {
    const response = yield call(profileApi.updateProfile, action.payload);
    yield put(updateProfileSuccess(response.data.data.user));
  } catch (error: any) {
    const errorMessage = error.response?.data?.message || 'Failed to update profile';
    yield put(updateProfileFailure(errorMessage));
  }
}

// Change password saga
function* changePasswordSaga(action: ReturnType<typeof changePasswordRequest>) {
  try {
    const response = yield call(profileApi.changePassword, action.payload);
    yield put(changePasswordSuccess(response.data.data.user));
  } catch (error: any) {
    const errorMessage = error.response?.data?.message || 'Failed to change password';
    yield put(changePasswordFailure(errorMessage));
  }
}

// Get user stats saga
function* getUserStatsSaga() {
  try {
    const response = yield call(profileApi.getUserStats);
    yield put(getUserStatsSuccess(response.data.data.stats));
  } catch (error: any) {
    const errorMessage = error.response?.data?.message || 'Failed to fetch user stats';
    yield put(getUserStatsFailure(errorMessage));
  }
}

export function* profileSaga() {
  yield takeLatest(getProfileRequest.type, getProfileSaga);
  yield takeLatest(updateProfileRequest.type, updateProfileSaga);
  yield takeLatest(changePasswordRequest.type, changePasswordSaga);
  yield takeLatest(getUserStatsRequest.type, getUserStatsSaga);
} 