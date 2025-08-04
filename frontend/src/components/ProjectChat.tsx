import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { format } from 'date-fns';
import {
  PaperAirplaneIcon,
  TrashIcon,
  EyeIcon,
  UserCircleIcon,
  ChatBubbleLeftRightIcon,
} from '@heroicons/react/24/outline';
import { useAppDispatch, useAppSelector } from '../store/hooks.ts';
import { useSocket } from '../contexts/SocketContext.tsx';
import { useAuth } from '../contexts/AuthContext.tsx';
import {
  getMessagesRequest,
  sendMessageRequest,
  markAsReadRequest,
  deleteMessageRequest,
  clearChat,
} from '../store/slices/chatSlice.ts';
import { Message } from '../services/chatApi.ts';

interface ChatFormData {
  message: string;
}

interface ProjectChatProps {
  projectId: string;
}

const ProjectChat: React.FC<ProjectChatProps> = ({ projectId }) => {
  const dispatch = useAppDispatch();
  const { socket, joinProject, leaveProject } = useSocket();
  const { user } = useAuth();
  
  const { messages, loading, error, typingUsers, currentProjectId } = useAppSelector(state => state.chat);
  const { user: currentUser } = useAppSelector(state => state.auth);
  
  
  const [isTyping, setIsTyping] = useState(false);
  const [typingTimeout, setTypingTimeout] = useState<NodeJS.Timeout | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const chatContainerRef = useRef<HTMLDivElement>(null);
  
  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors }
  } = useForm<ChatFormData>();

  const messageContent = watch('message');

  // Join project room when component mounts
  useEffect(() => {
    if (projectId) {
      joinProject(projectId);
      dispatch(getMessagesRequest({ projectId }));
    }

    return () => {
      if (projectId) {
        leaveProject(projectId);
        dispatch(clearChat());
      }
    };
  }, [projectId, joinProject, leaveProject, dispatch]);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Mark messages as read when they become visible
  useEffect(() => {
    if (messages.length > 0 && currentUser && projectId && !loading) {
      const unreadMessages = messages.filter(
        msg => !msg.readBy.includes(currentUser.id) && msg.senderId !== currentUser.id
      );
      
      if (unreadMessages.length > 0) {
        const messageIds = unreadMessages.map(msg => msg.id);
        
        // Add a small delay to prevent rapid calls
        const timeoutId = setTimeout(() => {
          dispatch(markAsReadRequest({ projectId, messageIds }));
        }, 100);
        
        return () => clearTimeout(timeoutId);
      }
    }
  }, [messages, currentUser, projectId, dispatch, loading]);

  // Handle typing indicators
  const handleTyping = useCallback(() => {
    if (!isTyping && socket && projectId && currentUser) {
      setIsTyping(true);
      socket.emit('typing-start', {
        projectId,
        userId: currentUser.id,
        userName: `${currentUser.firstName} ${currentUser.lastName}`
      });
    }

    // Clear existing timeout
    if (typingTimeout) {
      clearTimeout(typingTimeout);
    }

    // Set new timeout
    const timeout = setTimeout(() => {
      setIsTyping(false);
      if (socket && projectId && currentUser) {
        socket.emit('typing-stop', {
          projectId,
          userId: currentUser.id
        });
      }
    }, 2000);

    setTypingTimeout(timeout);
  }, [isTyping, socket, projectId, currentUser, typingTimeout]);

  const onSubmit = (data: ChatFormData) => {
    if (!projectId || !currentUser) {
      return;
    }

    if (data.message.trim()) {
      dispatch(sendMessageRequest({ projectId, content: data.message.trim() }));
    }
    
    // Clear form
    reset();
    
    // Stop typing
    if (typingTimeout) {
      clearTimeout(typingTimeout);
    }
    setIsTyping(false);
  };

  const handleDeleteMessage = (messageId: string) => {
    if (!projectId) return;
    dispatch(deleteMessageRequest({ projectId, messageId }));
  };

  const canDeleteMessage = (message: Message) => {
    return currentUser && (
      message.senderId === currentUser.id || 
      currentUser.role === 'ADMIN' || 
      currentUser.role === 'MANAGER'
    );
  };

  const getReadReceipts = (message: Message) => {
    return message.readBy && message.readBy.length > 0 ? `${message.readBy.length} read` : 'Unread';
  };

  const getRoleColor = (role: string) => {
    switch (role) {
      case 'ADMIN': return 'bg-red-100 text-red-800';
      case 'MANAGER': return 'bg-blue-100 text-blue-800';
      case 'MEMBER': return 'bg-green-100 text-green-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  // Show placeholder when chat is not fully set up
  if (error && error.includes('Project not found')) {
    return (
      <div className="flex flex-col h-full">
        <div className="flex items-center justify-between p-4 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900">Project Chat</h3>
          <div className="flex items-center space-x-2">
            <ChatBubbleLeftRightIcon className="h-5 w-5 text-gray-400" />
            <span className="text-sm text-gray-500">Real-time messaging</span>
          </div>
        </div>
        
        <div className="flex-1 flex items-center justify-center p-8">
          <div className="text-center">
            <ChatBubbleLeftRightIcon className="h-16 w-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">Chat Coming Soon!</h3>
            <p className="text-gray-600 mb-4">
              The real-time chat feature is being set up. You'll be able to:
            </p>
            <ul className="text-sm text-gray-500 space-y-1 mb-6">
              <li>• Send and receive messages in real-time</li>
              <li>• See typing indicators</li>
              <li>• View read receipts</li>
              <li>• Delete your own messages</li>
            </ul>
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <p className="text-sm text-blue-800">
                <strong>Project ID:</strong> {projectId}
              </p>
              <p className="text-sm text-blue-600 mt-1">
                Chat will be available once the database is fully configured.
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      {/* Chat Header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-200">
        <h3 className="text-lg font-semibold text-gray-900">Project Chat</h3>
        <div className="flex items-center space-x-2">
          <ChatBubbleLeftRightIcon className="h-5 w-5 text-gray-400" />
          <span className="text-sm text-gray-500">Real-time messaging</span>
        </div>
      </div>

      {/* Error Display */}
      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-lg m-4">
          <p className="text-red-700 text-sm">Error: {error}</p>
        </div>
      )}

      {/* Messages Container */}
      <div 
        ref={chatContainerRef}
        className="flex-1 overflow-y-auto p-4 space-y-4"
      >
        {loading ? (
          <div className="flex items-center justify-center h-32">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
          </div>
        ) : messages.length > 0 ? (
          messages
            .filter(message => message && typeof message === 'object') // Filter out undefined/null messages
            .map((message) => {
            // Skip rendering if message is invalid
            if (!message || !message.id) {
              return null;
            }
            
            return (
            <div key={message.id} className="flex items-start space-x-3">
              <div className="flex-shrink-0">
                <div className="w-8 h-8 rounded-full bg-primary-100 flex items-center justify-center">
                  <UserCircleIcon className="h-5 w-5 text-primary-600" />
                </div>
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center space-x-2 mb-1">
                  <span className="text-sm font-medium text-gray-900">
                    {message.sender?.firstName || 'Unknown'} {message.sender?.lastName || 'User'}
                  </span>
                  <span className={`px-2 py-1 text-xs font-medium rounded-full ${getRoleColor(message.sender?.role || 'MEMBER')}`}>
                    {message.sender?.role || 'MEMBER'}
                  </span>
                  <span className="text-xs text-gray-500">
                    {message.createdAt ? format(new Date(message.createdAt), 'MMM d, h:mm a') : 'Unknown time'}
                  </span>
                </div>
                <div className="bg-white border border-gray-200 rounded-lg p-3">
                  <p className="text-sm text-gray-900">{message.content || 'No content'}</p>
                </div>
                <div className="flex items-center justify-between mt-2">
                  <span className="text-xs text-gray-500 flex items-center">
                    <EyeIcon className="h-3 w-3 mr-1" />
                    {getReadReceipts(message)}
                  </span>
                  {canDeleteMessage(message) && (
                    <button
                      onClick={() => handleDeleteMessage(message.id)}
                      className="text-xs text-red-600 hover:text-red-800 flex items-center"
                    >
                      <TrashIcon className="h-3 w-3 mr-1" />
                      Delete
                    </button>
                  )}
                </div>
              </div>
            </div>
            );
          }).filter(Boolean) // Remove null entries
        ) : (
          <div className="text-center py-8">
            <ChatBubbleLeftRightIcon className="h-12 w-12 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500">No messages yet. Start the conversation!</p>
          </div>
        )}
        
        {/* Typing indicators */}
        {typingUsers.length > 0 && (
          <div className="flex items-center space-x-2 text-sm text-gray-500">
            <div className="flex space-x-1">
              <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
              <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
              <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
            </div>
            <span>{typingUsers.join(', ')} is typing...</span>
          </div>
        )}
        
        <div ref={messagesEndRef} />
      </div>

      {/* Message Input */}
      <div className="border-t border-gray-200 p-4">
        <form onSubmit={handleSubmit(onSubmit)} className="flex space-x-3">
          <div className="flex-1">
            <input
              {...register('message', { 
                required: 'Message is required',
                minLength: { value: 1, message: 'Message cannot be empty' }
              })}
              type="text"
              placeholder="Type your message..."
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              onKeyPress={handleTyping}
              disabled={loading}
            />
            {errors.message && (
              <p className="text-red-600 text-xs mt-1">{errors.message.message}</p>
            )}
          </div>
          <button
            type="submit"
            disabled={loading || !messageContent?.trim()}
            className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 focus:ring-2 focus:ring-primary-500 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <PaperAirplaneIcon className="h-4 w-4" />
          </button>
        </form>
      </div>
    </div>
  );
};

export default ProjectChat; 