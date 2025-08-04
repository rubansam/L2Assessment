import { call, put, takeLatest, select } from 'redux-saga/effects';
import { authApi, profileApi } from '../../services/api.ts';
import {
  loginRequest, loginSuccess, loginFailure,
  registerRequest, registerSuccess, registerFailure,
  getProfileRequest, getProfileSuccess, getProfileFailure,
  updateProfileRequest, updateProfileSuccess, updateProfileFailure,
} from '../slices/authSlice.ts';


// Login is handled directly in AuthContext to avoid conflicts

function* registerSaga(action: ReturnType<typeof registerRequest>) {
  try {
    const response = yield call(authApi.register, action.payload);
    if (response.data.data) {
      const { user, token } = response.data.data;
      localStorage.setItem('token', token);
      yield put(registerSuccess({ user, token }));
    } else {
      yield put(registerFailure('Registration failed'));
    }
  } catch (error: any) {
    const errorMessage = error.response?.data?.message || 'Registration failed';
    yield put(registerFailure(errorMessage));
  }
}

function* getProfileSaga() {
  try {
    const response = yield call(profileApi.getProfile);
    if (response.data.data) {
      yield put(getProfileSuccess(response.data.data.user));
    } else {
      yield put(getProfileFailure('Failed to get profile'));
    }
  } catch (error: any) {
    const errorMessage = error.response?.data?.message || 'Failed to get profile';
    yield put(getProfileFailure(errorMessage));
  }
}

function* updateProfileSaga(action: ReturnType<typeof updateProfileRequest>) {
  try {
    const response = yield call(profileApi.updateProfile, action.payload);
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

export function* authSaga() {
  yield takeLatest(registerRequest.type, registerSaga);
  yield takeLatest(getProfileRequest.type, getProfileSaga);
  yield takeLatest(updateProfileRequest.type, updateProfileSaga);
} 