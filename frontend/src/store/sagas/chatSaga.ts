import { call, put, takeLatest, select } from 'redux-saga/effects';
import { chatApi } from '../../services/chatApi.ts';
import {
  getMessagesRequest,
  getMessagesSuccess,
  getMessagesFailure,
  sendMessageRequest,
  sendMessageSuccess,
  sendMessageFailure,
  markAsReadRequest,
  markAsReadSuccess,
  markAsReadFailure,
  getUnreadCountRequest,
  getUnreadCountSuccess,
  getUnreadCountFailure,
  deleteMessageRequest,
  deleteMessageSuccess,
  deleteMessageFailure,
} from '../slices/chatSlice.ts';
import { useAuth } from '../../contexts/AuthContext.tsx';

// Get messages saga
function* getMessagesSaga(action: ReturnType<typeof getMessagesRequest>) {
  try {
    const { projectId, page = 1, limit = 50 } = action.payload;
    const response = yield call(chatApi.getMessages, projectId, page, limit);
    
    if (response.data.success) {
      yield put(getMessagesSuccess(response.data.data));
    } else {
      yield put(getMessagesFailure(response.data.message || 'Failed to fetch messages'));
    }
  } catch (error: any) {
    yield put(getMessagesFailure(error.response?.data?.message || 'Failed to fetch messages'));
  }
}

// Send message saga
function* sendMessageSaga(action: ReturnType<typeof sendMessageRequest>) {
  try {
    const { projectId, content } = action.payload;
    const response = yield call(chatApi.sendMessage, projectId, { content, projectId });
    if (response.data.success) {
      yield put(sendMessageSuccess(response.data.data));
    } else {
      yield put(sendMessageFailure(response.data.message || 'Failed to send message'));
    }
  } catch (error: any) {
    yield put(sendMessageFailure(error.response?.data?.message || 'Failed to send message'));
  }
}

// Mark as read saga
function* markAsReadSaga(action: ReturnType<typeof markAsReadRequest>) {
  try {
    const { projectId, messageIds } = action.payload;
    const response = yield call(chatApi.markAsRead, projectId, { messageIds });
    
    if (response.data.success) {
      // Get current user ID from auth state
      const authState = yield select((state: any) => state.auth);
      const currentUserId = authState.user?.id;
      
      yield put(markAsReadSuccess({ messageIds, readBy: currentUserId }));
    } else {
      yield put(markAsReadFailure(response.data.message || 'Failed to mark messages as read'));
    }
  } catch (error: any) {
    yield put(markAsReadFailure(error.response?.data?.message || 'Failed to mark messages as read'));
  }
}

// Get unread count saga
function* getUnreadCountSaga(action: ReturnType<typeof getUnreadCountRequest>) {
  try {
    const projectId = action.payload;
    const response = yield call(chatApi.getUnreadCount, projectId);
    
    if (response.data.success) {
      yield put(getUnreadCountSuccess({ projectId, count: response.data.data.unreadCount }));
    } else {
      yield put(getUnreadCountFailure(response.data.message || 'Failed to get unread count'));
    }
  } catch (error: any) {
    yield put(getUnreadCountFailure(error.response?.data?.message || 'Failed to get unread count'));
  }
}

// Delete message saga
function* deleteMessageSaga(action: ReturnType<typeof deleteMessageRequest>) {
  try {
    const { projectId, messageId } = action.payload;
    const response = yield call(chatApi.deleteMessage, projectId, messageId);
    
    if (response.data.success) {
      yield put(deleteMessageSuccess(messageId));
    } else {
      yield put(deleteMessageFailure(response.data.message || 'Failed to delete message'));
    }
  } catch (error: any) {
    yield put(deleteMessageFailure(error.response?.data?.message || 'Failed to delete message'));
  }
}

// Chat saga watcher
export function* chatSaga() {
  yield takeLatest(getMessagesRequest.type, getMessagesSaga);
  yield takeLatest(sendMessageRequest.type, sendMessageSaga);
  yield takeLatest(markAsReadRequest.type, markAsReadSaga);
  yield takeLatest(getUnreadCountRequest.type, getUnreadCountSaga);
  yield takeLatest(deleteMessageRequest.type, deleteMessageSaga);
} 