import { call, put, takeLatest } from 'redux-saga/effects';
import { analyticsApi } from '../../services/analyticsApi.ts';
import {
  getOverallAnalyticsRequest,
  getOverallAnalyticsSuccess,
  getOverallAnalyticsFailure,
  getProjectAnalyticsRequest,
  getProjectAnalyticsSuccess,
  getProjectAnalyticsFailure,
  getUserAnalyticsRequest,
  getUserAnalyticsSuccess,
  getUserAnalyticsFailure,
  getLeaderboardRequest,
  getLeaderboardSuccess,
  getLeaderboardFailure,
  getProjectProgressRequest,
  getProjectProgressSuccess,
  getProjectProgressFailure,
  getUserPerformanceRequest,
  getUserPerformanceSuccess,
  getUserPerformanceFailure,
  getTrendsRequest,
  getTrendsSuccess,
  getTrendsFailure,
  getBillableAnalyticsRequest,
  getBillableAnalyticsSuccess,
  getBillableAnalyticsFailure,
} from '../slices/analyticsSlice.ts';

// Overall analytics saga
function* getOverallAnalyticsSaga() {
  try {
    const response = yield call(analyticsApi.getOverall);
    yield put(getOverallAnalyticsSuccess(response.data.data.analytics));
  } catch (error: any) {
    const errorMessage = error.response?.data?.message || 'Failed to fetch overall analytics';
    yield put(getOverallAnalyticsFailure(errorMessage));
  }
}

// Project analytics saga
function* getProjectAnalyticsSaga(action: ReturnType<typeof getProjectAnalyticsRequest>) {
  try {
    const response = yield call(analyticsApi.getProjectAnalytics, action.payload);
    yield put(getProjectAnalyticsSuccess(response.data.data.analytics));
  } catch (error: any) {
    const errorMessage = error.response?.data?.message || 'Failed to fetch project analytics';
    yield put(getProjectAnalyticsFailure({ projectId: action.payload, error: errorMessage }));
  }
}

// User analytics saga
function* getUserAnalyticsSaga(action: ReturnType<typeof getUserAnalyticsRequest>) {
  try {
    const response = yield call(analyticsApi.getUserAnalytics, action.payload);
    yield put(getUserAnalyticsSuccess(response.data.data.analytics));
  } catch (error: any) {
    const errorMessage = error.response?.data?.message || 'Failed to fetch user analytics';
    yield put(getUserAnalyticsFailure({ userId: action.payload, error: errorMessage }));
  }
}

// Leaderboard saga
function* getLeaderboardSaga() {
  try {
    const response = yield call(analyticsApi.getLeaderboard);
    yield put(getLeaderboardSuccess(response.data.data.leaderboard));
  } catch (error: any) {
    const errorMessage = error.response?.data?.message || 'Failed to fetch leaderboard';
    yield put(getLeaderboardFailure(errorMessage));
  }
}

// Project progress saga
function* getProjectProgressSaga(action: ReturnType<typeof getProjectProgressRequest>) {
  try {
    const response = yield call(analyticsApi.getProjectProgress, action.payload);
    yield put(getProjectProgressSuccess(response.data.data.progress));
  } catch (error: any) {
    const errorMessage = error.response?.data?.message || 'Failed to fetch project progress';
    yield put(getProjectProgressFailure({ projectId: action.payload, error: errorMessage }));
  }
}

// User performance saga
function* getUserPerformanceSaga(action: ReturnType<typeof getUserPerformanceRequest>) {
  try {
    const response = yield call(analyticsApi.getUserPerformance, action.payload);
    yield put(getUserPerformanceSuccess(response.data.data.performance));
  } catch (error: any) {
    const errorMessage = error.response?.data?.message || 'Failed to fetch user performance';
    yield put(getUserPerformanceFailure({ userId: action.payload, error: errorMessage }));
  }
}

// Trends saga
function* getTrendsSaga(action: ReturnType<typeof getTrendsRequest>) {
  try {
    const response = yield call(analyticsApi.getTrends, action.payload);
    yield put(getTrendsSuccess(response.data.data.trends));
  } catch (error: any) {
    const errorMessage = error.response?.data?.message || 'Failed to fetch trends';
    yield put(getTrendsFailure(errorMessage));
  }
}

// Billable analytics saga
function* getBillableAnalyticsSaga() {
  try {
    const response = yield call(analyticsApi.getBillableAnalytics);
    yield put(getBillableAnalyticsSuccess(response.data.data.billableAnalytics));
  } catch (error: any) {
    const errorMessage = error.response?.data?.message || 'Failed to fetch billable analytics';
    yield put(getBillableAnalyticsFailure(errorMessage));
  }
}

export function* analyticsSaga() {
  yield takeLatest(getOverallAnalyticsRequest.type, getOverallAnalyticsSaga);
  yield takeLatest(getProjectAnalyticsRequest.type, getProjectAnalyticsSaga);
  yield takeLatest(getUserAnalyticsRequest.type, getUserAnalyticsSaga);
  yield takeLatest(getLeaderboardRequest.type, getLeaderboardSaga);
  yield takeLatest(getProjectProgressRequest.type, getProjectProgressSaga);
  yield takeLatest(getUserPerformanceRequest.type, getUserPerformanceSaga);
  yield takeLatest(getTrendsRequest.type, getTrendsSaga);
  yield takeLatest(getBillableAnalyticsRequest.type, getBillableAnalyticsSaga);
} 