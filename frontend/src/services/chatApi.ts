import api from './api.ts';

export interface Message {
  id: string;
  content: string;
  projectId: string;
  senderId: string;
  readBy: string[];
  createdAt: string;
  updatedAt: string;
  sender: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    avatar?: string;
    role: string;
  };
}

export interface ChatPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface SendMessageData {
  content: string;
  projectId: string;
}

export interface MarkAsReadData {
  messageIds: string[];
}

export const chatApi = {
  // Get project messages
  getMessages: (projectId: string, page = 1, limit = 50) =>
    api.get(`/chat/${projectId}?page=${page}&limit=${limit}`),

  // Send message
  sendMessage: (projectId: string, data: SendMessageData) =>
    api.post(`/chat/${projectId}`, data),

  // Mark messages as read
  markAsRead: (projectId: string, data: MarkAsReadData) =>
    api.put(`/chat/${projectId}/read`, data),

  // Get unread count
  getUnreadCount: (projectId: string) =>
    api.get(`/chat/${projectId}/unread`),

  // Delete message
  deleteMessage: (projectId: string, messageId: string) =>
    api.delete(`/chat/${projectId}/${messageId}`)
}; 