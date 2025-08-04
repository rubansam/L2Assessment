import { call, put, takeLatest } from 'redux-saga/effects';
import api  from '../../services/api.ts';
import {
  getDashboardDataRequest,
  getDashboardDataSuccess,
  getDashboardDataFailure,
} from '../slices/dashboardSlice.ts';

// Get dashboard data
function* getDashboardDataSaga() {
  try {
    const response = yield call(api.get, '/dashboard');
    
    // Validate response structure
    const data = response.data?.data;
    if (!data) {
      throw new Error('Invalid response structure');
    }
    
    // Ensure arrays are always defined
    const dashboardData = {
      stats: data.stats || {
        totalActiveProjects: 0,
        totalTasks: 0,
        completedTasks: 0,
        pendingTasks: 0,
        tasksByStatus: {
          TODO: 0,
          IN_PROGRESS: 0,
          ON_HOLD: 0,
          COMPLETED: 0,
        }
      },
      activeProjects: data.activeProjects || [],
      recentTasks: data.recentTasks || [],
      tasksByStatus: data.tasksByStatus || {
        TODO: [],
        IN_PROGRESS: [],
        ON_HOLD: [],
        COMPLETED: []
      }
    };
    
    yield put(getDashboardDataSuccess(dashboardData));
  } catch (error: any) {
    const errorMessage = error.response?.data?.message || error.message || 'Failed to fetch dashboard data';
    yield put(getDashboardDataFailure(errorMessage));
  }
}

export function* dashboardSaga() {
  yield takeLatest(getDashboardDataRequest.type, getDashboardDataSaga);
} 