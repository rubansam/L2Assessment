import { call, put, takeLatest } from 'redux-saga/effects';
import { notificationsApi } from '../../services/api.ts';
import {
  getNotificationsRequest,
  getNotificationsSuccess,
  getNotificationsFailure,
  markNotificationReadRequest,
  markNotificationReadSuccess,
  markNotificationReadFailure,
  markAllNotificationsReadRequest,
  markAllNotificationsReadSuccess,
  markAllNotificationsReadFailure,
  deleteNotificationRequest,
  deleteNotificationSuccess,
  deleteNotificationFailure,
  deleteReadNotificationsRequest,
  deleteReadNotificationsSuccess,
  deleteReadNotificationsFailure,
  clearAllNotificationsRequest,
  clearAllNotificationsSuccess,
  clearAllNotificationsFailure,
} from '../slices/notificationSlice.ts';

// Get notifications saga
function* getNotificationsSaga(action: ReturnType<typeof getNotificationsRequest>) {
  try {
    const response = yield call(notificationsApi.getAll, action.payload);
    yield put(getNotificationsSuccess(response.data.data));
  } catch (error: any) {
    const errorMessage = error.response?.data?.message || 'Failed to fetch notifications';
    yield put(getNotificationsFailure(errorMessage));
  }
}

// Mark notification as read saga
function* markNotificationReadSaga(action: ReturnType<typeof markNotificationReadRequest>) {
  try {
    const response = yield call(notificationsApi.markAsRead, action.payload);
    yield put(markNotificationReadSuccess(response.data.data.notification));
  } catch (error: any) {
    const errorMessage = error.response?.data?.message || 'Failed to mark notification as read';
    yield put(markNotificationReadFailure(errorMessage));
  }
}

// Mark all notifications as read saga
function* markAllNotificationsReadSaga() {
  try {
    yield call(notificationsApi.markAllAsRead);
    yield put(markAllNotificationsReadSuccess());
  } catch (error: any) {
    const errorMessage = error.response?.data?.message || 'Failed to mark all notifications as read';
    yield put(markAllNotificationsReadFailure(errorMessage));
  }
}

// Delete notification saga
function* deleteNotificationSaga(action: ReturnType<typeof deleteNotificationRequest>) {
  try {
    yield call(notificationsApi.delete, action.payload);
    yield put(deleteNotificationSuccess(action.payload));
  } catch (error: any) {
    const errorMessage = error.response?.data?.message || 'Failed to delete notification';
    yield put(deleteNotificationFailure(errorMessage));
  }
}

// Delete read notifications saga
function* deleteReadNotificationsSaga() {
  try {
    yield call(notificationsApi.deleteRead);
    yield put(deleteReadNotificationsSuccess());
  } catch (error: any) {
    const errorMessage = error.response?.data?.message || 'Failed to delete read notifications';
    yield put(deleteReadNotificationsFailure(errorMessage));
  }
}

export function* notificationSaga() {
  yield takeLatest(getNotificationsRequest.type, getNotificationsSaga);
  yield takeLatest(markNotificationReadRequest.type, markNotificationReadSaga);
  yield takeLatest(markAllNotificationsReadRequest.type, markAllNotificationsReadSaga);
  yield takeLatest(deleteNotificationRequest.type, deleteNotificationSaga);
  yield takeLatest(deleteReadNotificationsRequest.type, deleteReadNotificationsSaga);
}
