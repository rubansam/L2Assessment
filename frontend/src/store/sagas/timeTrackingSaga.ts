import { call, put, takeLatest } from 'redux-saga/effects';
import api from '../../services/api.ts';
import {
  getTimeEntriesRequest,
  getTimeEntriesSuccess,
  getTimeEntriesFailure,
  getTimeTrackingSummaryRequest,
  getTimeTrackingSummarySuccess,
  getTimeTrackingSummaryFailure,
  createTimeEntryRequest,
  createTimeEntrySuccess,
  createTimeEntryFailure,
  createBulkTimeEntriesRequest,
  createBulkTimeEntriesSuccess,
  createBulkTimeEntriesFailure,
  updateTimeEntryRequest,
  updateTimeEntrySuccess,
  updateTimeEntryFailure,
  deleteTimeEntryRequest,
  deleteTimeEntrySuccess,
  deleteTimeEntryFailure,
  getProjectAnalyticsRequest,
  getProjectAnalyticsSuccess,
  getProjectAnalyticsFailure,
} from '../slices/timeTrackingSlice.ts';

// Get time entries
function* getTimeEntriesSaga(action: ReturnType<typeof getTimeEntriesRequest>) {
  try {
    const params = new URLSearchParams();
    Object.entries(action.payload).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        params.append(key, value.toString());
      }
    });

    const response = yield call(api.get, `/time-entries?${params.toString()}`);
    yield put(getTimeEntriesSuccess(response.data.data));
  } catch (error: any) {
    const errorMessage = error.response?.data?.message || 'Failed to fetch time entries';
    yield put(getTimeEntriesFailure(errorMessage));
  }
}

// Get time tracking summary
function* getTimeTrackingSummarySaga(action: ReturnType<typeof getTimeTrackingSummaryRequest>) {
  try {
    const params = new URLSearchParams();
    Object.entries(action.payload).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        params.append(key, value.toString());
      }
    });

    const response = yield call(api.get, `/time-entries/summary?${params.toString()}`);
    yield put(getTimeTrackingSummarySuccess(response.data.data));
  } catch (error: any) {
    const errorMessage = error.response?.data?.message || 'Failed to fetch time tracking summary';
    yield put(getTimeTrackingSummaryFailure(errorMessage));
  }
}

// Create time entry
function* createTimeEntrySaga(action: ReturnType<typeof createTimeEntryRequest>) {
  try {
    const response = yield call(api.post, '/time-entries', action.payload);
    yield put(createTimeEntrySuccess(response.data.data.timeEntry));
  } catch (error: any) {
    const errorMessage = error.response?.data?.message || 'Failed to create time entry';
    yield put(createTimeEntryFailure(errorMessage));
  }
}

// Create bulk time entries
function* createBulkTimeEntriesSaga(action: ReturnType<typeof createBulkTimeEntriesRequest>) {
  try {
    const response = yield call(api.post, '/time-entries/bulk', action.payload);
    yield put(createBulkTimeEntriesSuccess(response.data.data.timeEntries));
  } catch (error: any) {
    const errorMessage = error.response?.data?.message || 'Failed to create bulk time entries';
    yield put(createBulkTimeEntriesFailure(errorMessage));
  }
}

// Update time entry
function* updateTimeEntrySaga(action: ReturnType<typeof updateTimeEntryRequest>) {
  try {
    const { id, data } = action.payload;
    const response = yield call(api.put, `/time-entries/${id}`, data);
    yield put(updateTimeEntrySuccess(response.data.data.timeEntry));
  } catch (error: any) {
    const errorMessage = error.response?.data?.message || 'Failed to update time entry';
    yield put(updateTimeEntryFailure(errorMessage));
  }
}

// Delete time entry
function* deleteTimeEntrySaga(action: ReturnType<typeof deleteTimeEntryRequest>) {
  try {
    yield call(api.delete, `/time-entries/${action.payload}`);
    yield put(deleteTimeEntrySuccess(action.payload));
  } catch (error: any) {
    const errorMessage = error.response?.data?.message || 'Failed to delete time entry';
    yield put(deleteTimeEntryFailure(errorMessage));
  }
}

// Get project analytics
function* getProjectAnalyticsSaga(action: ReturnType<typeof getProjectAnalyticsRequest>) {
  try {
    const { projectId, startDate, endDate } = action.payload;
    const params = new URLSearchParams();
    if (startDate) params.append('startDate', startDate);
    if (endDate) params.append('endDate', endDate);

    const response = yield call(api.get, `/time-entries/analytics/project/${projectId}?${params.toString()}`);
    yield put(getProjectAnalyticsSuccess(response.data.data));
  } catch (error: any) {
    const errorMessage = error.response?.data?.message || 'Failed to fetch project analytics';
    yield put(getProjectAnalyticsFailure(errorMessage));
  }
}

export function* timeTrackingSaga() {
  yield takeLatest(getTimeEntriesRequest.type, getTimeEntriesSaga);
  yield takeLatest(getTimeTrackingSummaryRequest.type, getTimeTrackingSummarySaga);
  yield takeLatest(createTimeEntryRequest.type, createTimeEntrySaga);
  yield takeLatest(createBulkTimeEntriesRequest.type, createBulkTimeEntriesSaga);
  yield takeLatest(updateTimeEntryRequest.type, updateTimeEntrySaga);
  yield takeLatest(deleteTimeEntryRequest.type, deleteTimeEntrySaga);
  yield takeLatest(getProjectAnalyticsRequest.type, getProjectAnalyticsSaga);
} 