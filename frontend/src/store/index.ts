import { configureStore } from '@reduxjs/toolkit';
import createSagaMiddleware from 'redux-saga';
import { all } from 'redux-saga/effects';

// Import reducers
import authReducer from './slices/authSlice.ts';
import projectReducer from './slices/projectSlice.ts';
import taskReducer from './slices/taskSlice.ts';
import timeTrackingReducer from './slices/timeTrackingSlice.ts';
import notificationReducer from './slices/notificationSlice.ts';
import dashboardReducer from './slices/dashboardSlice.ts';
import analyticsReducer from './slices/analyticsSlice.ts';
import profileReducer from './slices/profileSlice.ts';
import chatReducer from './slices/chatSlice.ts';
import userReducer from './slices/userSlice.ts';

// Import sagas
import { authSaga } from './sagas/authSaga.ts';
import { projectSaga } from './sagas/projectSaga.ts';
import { taskSaga } from './sagas/taskSaga.ts';
import { timeTrackingSaga } from './sagas/timeTrackingSaga.ts';
import { notificationSaga } from './sagas/notificationSaga.ts';
import { dashboardSaga } from './sagas/dashboardSaga.ts';
import { analyticsSaga } from './sagas/analyticsSaga.ts';
import { profileSaga } from './sagas/profileSaga.ts';
import { chatSaga } from './sagas/chatSaga.ts';
import { userSaga } from './sagas/userSaga.ts';

// Create saga middleware
const sagaMiddleware = createSagaMiddleware();

// Root saga
function* rootSaga() {
  yield all([
    authSaga(),
    projectSaga(),
    taskSaga(),
    timeTrackingSaga(),
    notificationSaga(),
    dashboardSaga(),
    analyticsSaga(),
    profileSaga(),
    chatSaga(),
    userSaga(),
  ]);
}

// Configure store
export const store = configureStore({
  reducer: {
    auth: authReducer,
    projects: projectReducer,
    tasks: taskReducer,
    timeTracking: timeTrackingReducer,
    notifications: notificationReducer,
    dashboard: dashboardReducer,
    analytics: analyticsReducer,
    profile: profileReducer,
    chat: chatReducer,
    user: userReducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      thunk: false,
      serializableCheck: {
        ignoredActions: ['persist/PERSIST', 'persist/REHYDRATE'],
      },
    }).concat(sagaMiddleware),
});

// Run saga
sagaMiddleware.run(rootSaga);

// Export types
export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch; 