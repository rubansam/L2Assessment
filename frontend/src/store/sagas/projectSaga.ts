import { call, put, takeLatest } from 'redux-saga/effects';
import { projectsApi } from '../../services/api.ts';
import {
  getProjectsRequest, getProjectsSuccess, getProjectsFailure,
  getProjectRequest, getProjectSuccess, getProjectFailure,
  createProjectRequest, createProjectSuccess, createProjectFailure,
  updateProjectRequest, updateProjectSuccess, updateProjectFailure,
  deleteProjectRequest, deleteProjectSuccess, deleteProjectFailure,
} from '../slices/projectSlice.ts';

function* getProjectsSaga(action: ReturnType<typeof getProjectsRequest>) {
  try {
    const response = yield call(projectsApi.getAll, action.payload);
    if (response.data.data) {
      yield put(getProjectsSuccess(response.data.data.projects));
    } else {
      yield put(getProjectsFailure('Failed to fetch projects'));
    }
  } catch (error: any) {
    const errorMessage = error.response?.data?.message || 'Failed to fetch projects';
    yield put(getProjectsFailure(errorMessage));
  }
}

function* getProjectSaga(action: ReturnType<typeof getProjectRequest>) {
  try {
    const response = yield call(projectsApi.getById, action.payload);
    if (response.data.data) {
      yield put(getProjectSuccess(response.data.data.project));
    } else {
      yield put(getProjectFailure('Failed to fetch project'));
    }
  } catch (error: any) {
    const errorMessage = error.response?.data?.message || 'Failed to fetch project';
    yield put(getProjectFailure(errorMessage));
  }
}

function* createProjectSaga(action: ReturnType<typeof createProjectRequest>) {
  try {
    const response = yield call(projectsApi.create, action.payload);
    if (response.data.data) {
      yield put(createProjectSuccess(response.data.data.project));
    } else {
      yield put(createProjectFailure('Failed to create project'));
    }
  } catch (error: any) {
    console.error('Saga: Error creating project:', error);
    const errorMessage = error.response?.data?.message || 'Failed to create project';
    yield put(createProjectFailure(errorMessage));
  }
}

function* updateProjectSaga(action: ReturnType<typeof updateProjectRequest>) {
  try {
    const response = yield call(projectsApi.update, action.payload.id, action.payload.data);
    if (response.data.data) {
      yield put(updateProjectSuccess(response.data.data.project));
    } else {
      yield put(updateProjectFailure('Failed to update project'));
    }
  } catch (error: any) {
    const errorMessage = error.response?.data?.message || 'Failed to update project';
    yield put(updateProjectFailure(errorMessage));
  }
}

function* deleteProjectSaga(action: ReturnType<typeof deleteProjectRequest>) {
  try {
    yield call(projectsApi.delete, action.payload);
    yield put(deleteProjectSuccess(action.payload));
  } catch (error: any) {
    const errorMessage = error.response?.data?.message || 'Failed to delete project';
    yield put(deleteProjectFailure(errorMessage));
  }
}

export function* projectSaga() {
  yield takeLatest(getProjectsRequest.type, getProjectsSaga);
  yield takeLatest(getProjectRequest.type, getProjectSaga);
  yield takeLatest(createProjectRequest.type, createProjectSaga);
  yield takeLatest(updateProjectRequest.type, updateProjectSaga);
  yield takeLatest(deleteProjectRequest.type, deleteProjectSaga);
} 