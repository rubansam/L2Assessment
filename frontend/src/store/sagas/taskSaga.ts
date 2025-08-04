import { call, put, takeLatest } from 'redux-saga/effects';
import { tasksApi } from '../../services/api.ts';
import {
  getTasksRequest,
  getTasksSuccess,
  getTasksFailure,
  getTaskRequest,
  getTaskSuccess,
  getTaskFailure,
  createTaskRequest,
  createTaskSuccess,
  createTaskFailure,
  updateTaskRequest,
  updateTaskSuccess,
  updateTaskFailure,
  deleteTaskRequest,
  deleteTaskSuccess,
  deleteTaskFailure,
} from '../slices/taskSlice.ts';

// Get all tasks
function* getTasksSaga(action: ReturnType<typeof getTasksRequest>) {
  try {
    const response = yield call(tasksApi.getAll, action.payload);
    yield put(getTasksSuccess(response.data.data.tasks));
  } catch (error: any) {
    console.error('TaskSaga: Error fetching tasks:', error);
    const errorMessage = error.response?.data?.message || 'Failed to fetch tasks';
    yield put(getTasksFailure(errorMessage));
  }
}

// Get single task
function* getTaskSaga(action: ReturnType<typeof getTaskRequest>) {
  try {
    const response = yield call(tasksApi.getById, action.payload);
    yield put(getTaskSuccess(response.data.data.task));
  } catch (error: any) {
    const errorMessage = error.response?.data?.message || 'Failed to fetch task';
    yield put(getTaskFailure(errorMessage));
  }
}

// Create task
function* createTaskSaga(action: ReturnType<typeof createTaskRequest>) {
  try {
    const response = yield call(tasksApi.create, action.payload);
    yield put(createTaskSuccess(response.data.data.task));
  } catch (error: any) {
    const errorMessage = error.response?.data?.message || 'Failed to create task';
    yield put(createTaskFailure(errorMessage));
  }
}

// Update task
function* updateTaskSaga(action: ReturnType<typeof updateTaskRequest>) {
  try {
    const { id, data } = action.payload;
    const response = yield call(tasksApi.update, id, data);
    yield put(updateTaskSuccess(response.data.data.task));
  } catch (error: any) {
    const errorMessage = error.response?.data?.message || 'Failed to update task';
    yield put(updateTaskFailure(errorMessage));
  }
}

// Delete task
function* deleteTaskSaga(action: ReturnType<typeof deleteTaskRequest>) {
  try {
    yield call(tasksApi.delete, action.payload);
    yield put(deleteTaskSuccess(action.payload));
  } catch (error: any) {
    const errorMessage = error.response?.data?.message || 'Failed to delete task';
    yield put(deleteTaskFailure(errorMessage));
  }
}

export function* taskSaga() {
  yield takeLatest(getTasksRequest.type, getTasksSaga);
  yield takeLatest(getTaskRequest.type, getTaskSaga);
  yield takeLatest(createTaskRequest.type, createTaskSaga);
  yield takeLatest(updateTaskRequest.type, updateTaskSaga);
  yield takeLatest(deleteTaskRequest.type, deleteTaskSaga);
} 