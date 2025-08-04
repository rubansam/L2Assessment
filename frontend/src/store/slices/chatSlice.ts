import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { Message, ChatPagination } from '../../services/chatApi';

interface ChatState {
  messages: Message[];
  pagination: ChatPagination | null;
  loading: boolean;
  error: string | null;
  typingUsers: { [userId: string]: string }; // userId -> userName
  unreadCounts: { [projectId: string]: number };
  currentProjectId: string | null;
}

const initialState: ChatState = {
  messages: [],
  pagination: null,
  loading: false,
  error: null,
  typingUsers: {},
  unreadCounts: {},
  currentProjectId: null,
};

const chatSlice = createSlice({
  name: 'chat',
  initialState,
  reducers: {
    // Get messages
    getMessagesRequest: (state, action: PayloadAction<{ projectId: string; page?: number; limit?: number }>) => {
      state.loading = true;
      state.error = null;
      state.currentProjectId = action.payload.projectId;
    },
    getMessagesSuccess: (state, action: PayloadAction<{ messages: Message[]; pagination: ChatPagination }>) => {
      state.loading = false;
      state.messages = action.payload.messages;
      state.pagination = action.payload.pagination;
      state.error = null;
    },
    getMessagesFailure: (state, action: PayloadAction<string>) => {
      state.loading = false;
      state.error = action.payload;
    },

    // Send message
    sendMessageRequest: (state, action: PayloadAction<{ projectId: string; content: string }>) => {
      state.loading = true;
      state.error = null;
    },
    sendMessageSuccess: (state, action: PayloadAction<Message>) => {
      state.loading = false;
      state.messages.push(action.payload);
      state.error = null;
    },
    sendMessageFailure: (state, action: PayloadAction<string>) => {
      state.loading = false;
      state.error = action.payload;
    },

    // Mark as read
    markAsReadRequest: (state, action: PayloadAction<{ projectId: string; messageIds: string[] }>) => {
      // Optimistic update
      const { messageIds } = action.payload;
      state.messages = state.messages.map(msg => 
        messageIds.includes(msg.id) 
          ? { ...msg, readBy: [...msg.readBy, 'current-user'] } // Will be replaced with actual user ID
          : msg
      );
    },
    markAsReadSuccess: (state, action: PayloadAction<{ messageIds: string[]; readBy: string }>) => {
      const { messageIds, readBy } = action.payload;
      state.messages = state.messages.map(msg => 
        messageIds.includes(msg.id) && !msg.readBy.includes(readBy)
          ? { ...msg, readBy: [...msg.readBy, readBy] }
          : msg
      );
    },
    markAsReadFailure: (state, action: PayloadAction<string>) => {
      state.error = action.payload;
    },

    // Get unread count
    getUnreadCountRequest: (state, action: PayloadAction<string>) => {
      // No loading state for this
    },
    getUnreadCountSuccess: (state, action: PayloadAction<{ projectId: string; count: number }>) => {
      const { projectId, count } = action.payload;
      state.unreadCounts[projectId] = count;
    },
    getUnreadCountFailure: (state, action: PayloadAction<string>) => {
      state.error = action.payload;
    },

    // Delete message
    deleteMessageRequest: (state, action: PayloadAction<{ projectId: string; messageId: string }>) => {
      state.loading = true;
      state.error = null;
    },
    deleteMessageSuccess: (state, action: PayloadAction<string>) => {
      state.loading = false;
      state.messages = state.messages.filter(msg => msg.id !== action.payload);
      state.error = null;
    },
    deleteMessageFailure: (state, action: PayloadAction<string>) => {
      state.loading = false;
      state.error = action.payload;
    },

    // Real-time events
    messageReceived: (state, action: PayloadAction<Message>) => {
      const message = action.payload;
      // Only add if not already present
      if (!state.messages.find(msg => msg.id === message.id)) {
        state.messages.push(message);
        // Increment unread count if not from current user
        if (message.senderId !== 'current-user') { // Will be replaced with actual user ID
          state.unreadCounts[message.projectId] = (state.unreadCounts[message.projectId] || 0) + 1;
        }
      }
    },
    messageDeleted: (state, action: PayloadAction<string>) => {
      const messageId = action.payload;
      state.messages = state.messages.filter(msg => msg.id !== messageId);
    },
    messagesRead: (state, action: PayloadAction<{ messageIds: string[]; readBy: string }>) => {
      const { messageIds, readBy } = action.payload;
      state.messages = state.messages.map(msg => 
        messageIds.includes(msg.id) && !msg.readBy.includes(readBy)
          ? { ...msg, readBy: [...msg.readBy, readBy] }
          : msg
      );
    },
    userTyping: (state, action: PayloadAction<{ userId: string; userName?: string; isTyping: boolean }>) => {
      const { userId, userName, isTyping } = action.payload;
      if (isTyping && userName) {
        state.typingUsers[userId] = userName;
      } else {
        delete state.typingUsers[userId];
      }
    },

    // Clear chat
    clearChat: (state) => {
      state.messages = [];
      state.pagination = null;
      state.typingUsers = {};
      state.currentProjectId = null;
    },

    // Clear error
    clearError: (state) => {
      state.error = null;
    },
  },
});

export const {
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
  messageReceived,
  messageDeleted,
  messagesRead,
  userTyping,
  clearChat,
  clearError,
} = chatSlice.actions;

export default chatSlice.reducer; 