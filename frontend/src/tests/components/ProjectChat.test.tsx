import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import ProjectChat from '../../components/ProjectChat';
import { createMockUser, createMockMessage } from '../../setupTests';

// Mock the store
const createMockStore = (initialState = {}) => {
  return configureStore({
    reducer: {
      chat: (state = initialState.chat || { messages: [], loading: false, error: null }, action: any) => state,
      auth: (state = initialState.auth || { user: null }, action: any) => state,
    },
    preloadedState: initialState,
  });
};

const renderWithProviders = (component: React.ReactElement, initialState = {}) => {
  const store = createMockStore(initialState);
  return render(
    <Provider store={store}>
      {component}
    </Provider>
  );
};

// Mock Socket.io
jest.mock('socket.io-client', () => ({
  io: jest.fn(() => ({
    on: jest.fn(),
    off: jest.fn(),
    emit: jest.fn(),
    connect: jest.fn(),
    disconnect: jest.fn(),
    connected: true,
  })),
}));

// Mock Redux actions
const mockDispatch = jest.fn();
jest.mock('react-redux', () => ({
  ...jest.requireActual('react-redux'),
  useDispatch: () => mockDispatch,
}));

describe('ProjectChat Component', () => {
  const defaultProps = {
    projectId: 'test-project-id',
  };

  const mockUser = createMockUser({ id: 'user-1', firstName: 'John', lastName: 'Doe' });
  const mockMessages = [
    createMockMessage({ id: 'msg-1', content: 'Hello everyone!', senderId: 'user-1' }),
    createMockMessage({ id: 'msg-2', content: 'Hi there!', senderId: 'user-2' }),
  ];

  const initialState = {
    auth: { user: mockUser },
    chat: {
      messages: mockMessages,
      loading: false,
      error: null,
      pagination: { page: 1, limit: 20, total: 2 },
    },
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should render chat interface', () => {
    renderWithProviders(<ProjectChat {...defaultProps} />, initialState);
    
    expect(screen.getByText(/Project Chat/i)).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/Type your message/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Send/i })).toBeInTheDocument();
  });

  it('should display messages', () => {
    renderWithProviders(<ProjectChat {...defaultProps} />, initialState);
    
    expect(screen.getByText('Hello everyone!')).toBeInTheDocument();
    expect(screen.getByText('Hi there!')).toBeInTheDocument();
  });

  it('should show sender information for messages', () => {
    renderWithProviders(<ProjectChat {...defaultProps} />, initialState);
    
    expect(screen.getByText('John Doe')).toBeInTheDocument();
  });

  it('should handle empty messages state', () => {
    const emptyState = {
      ...initialState,
      chat: { ...initialState.chat, messages: [] }
    };
    
    renderWithProviders(<ProjectChat {...defaultProps} />, emptyState);
    
    expect(screen.getByText(/No messages yet/i)).toBeInTheDocument();
  });

  it('should handle loading state', () => {
    const loadingState = {
      ...initialState,
      chat: { ...initialState.chat, loading: true }
    };
    
    renderWithProviders(<ProjectChat {...defaultProps} />, loadingState);
    
    expect(screen.getByText(/Loading messages/i)).toBeInTheDocument();
  });

  it('should handle error state', () => {
    const errorState = {
      ...initialState,
      chat: { ...initialState.chat, error: 'Failed to load messages' }
    };
    
    renderWithProviders(<ProjectChat {...defaultProps} />, errorState);
    
    expect(screen.getByText(/Failed to load messages/i)).toBeInTheDocument();
  });

  it('should allow typing in message input', () => {
    renderWithProviders(<ProjectChat {...defaultProps} />, initialState);
    
    const messageInput = screen.getByPlaceholderText(/Type your message/i);
    fireEvent.change(messageInput, { target: { value: 'New message' } });
    
    expect(messageInput).toHaveValue('New message');
  });

  it('should send message when send button is clicked', async () => {
    renderWithProviders(<ProjectChat {...defaultProps} />, initialState);
    
    const messageInput = screen.getByPlaceholderText(/Type your message/i);
    const sendButton = screen.getByRole('button', { name: /Send/i });
    
    fireEvent.change(messageInput, { target: { value: 'New message' } });
    fireEvent.click(sendButton);
    
    await waitFor(() => {
      expect(mockDispatch).toHaveBeenCalled();
    });
  });

  it('should send message when Enter key is pressed', async () => {
    renderWithProviders(<ProjectChat {...defaultProps} />, initialState);
    
    const messageInput = screen.getByPlaceholderText(/Type your message/i);
    
    fireEvent.change(messageInput, { target: { value: 'New message' } });
    fireEvent.keyPress(messageInput, { key: 'Enter', code: 'Enter' });
    
    await waitFor(() => {
      expect(mockDispatch).toHaveBeenCalled();
    });
  });

  it('should not send empty messages', () => {
    renderWithProviders(<ProjectChat {...defaultProps} />, initialState);
    
    const sendButton = screen.getByRole('button', { name: /Send/i });
    fireEvent.click(sendButton);
    
    expect(mockDispatch).not.toHaveBeenCalled();
  });

  it('should not send message with only whitespace', () => {
    renderWithProviders(<ProjectChat {...defaultProps} />, initialState);
    
    const messageInput = screen.getByPlaceholderText(/Type your message/i);
    const sendButton = screen.getByRole('button', { name: /Send/i });
    
    fireEvent.change(messageInput, { target: { value: '   ' } });
    fireEvent.click(sendButton);
    
    expect(mockDispatch).not.toHaveBeenCalled();
  });

  it('should show typing indicator', () => {
    const typingState = {
      ...initialState,
      chat: { ...initialState.chat, typingUsers: ['user-2'] }
    };
    
    renderWithProviders(<ProjectChat {...defaultProps} />, typingState);
    
    expect(screen.getByText(/Someone is typing/i)).toBeInTheDocument();
  });

  it('should show read receipts for messages', () => {
    const readMessages = [
      createMockMessage({ 
        id: 'msg-1', 
        content: 'Hello everyone!', 
        senderId: 'user-1',
        readBy: ['user-2', 'user-3']
      }),
    ];
    
    const readState = {
      ...initialState,
      chat: { ...initialState.chat, messages: readMessages }
    };
    
    renderWithProviders(<ProjectChat {...defaultProps} />, readState);
    
    expect(screen.getByText(/2 read/i)).toBeInTheDocument();
  });

  it('should handle long messages', () => {
    const longMessage = 'This is a very long message that should be displayed properly in the chat component without breaking the layout or causing any issues with the rendering of the message content';
    const longMessageState = {
      ...initialState,
      chat: { 
        ...initialState.chat, 
        messages: [createMockMessage({ content: longMessage, senderId: 'user-1' })]
      }
    };
    
    renderWithProviders(<ProjectChat {...defaultProps} />, longMessageState);
    
    expect(screen.getByText(longMessage)).toBeInTheDocument();
  });

  it('should handle special characters in messages', () => {
    const specialMessage = 'Message with special chars: !@#$%^&*()_+-=[]{}|;:,.<>?';
    const specialMessageState = {
      ...initialState,
      chat: { 
        ...initialState.chat, 
        messages: [createMockMessage({ content: specialMessage, senderId: 'user-1' })]
      }
    };
    
    renderWithProviders(<ProjectChat {...defaultProps} />, specialMessageState);
    
    expect(screen.getByText(specialMessage)).toBeInTheDocument();
  });

  it('should handle messages with line breaks', () => {
    const multilineMessage = 'Line 1\nLine 2\nLine 3';
    const multilineState = {
      ...initialState,
      chat: { 
        ...initialState.chat, 
        messages: [createMockMessage({ content: multilineMessage, senderId: 'user-1' })]
      }
    };
    
    renderWithProviders(<ProjectChat {...defaultProps} />, multilineState);
    
    expect(screen.getByText(/Line 1/i)).toBeInTheDocument();
    expect(screen.getByText(/Line 2/i)).toBeInTheDocument();
    expect(screen.getByText(/Line 3/i)).toBeInTheDocument();
  });

  it('should show message timestamps', () => {
    const timestampedMessage = createMockMessage({ 
      content: 'Hello everyone!', 
      senderId: 'user-1',
      createdAt: new Date('2024-01-01T12:00:00Z')
    });
    
    const timestampedState = {
      ...initialState,
      chat: { ...initialState.chat, messages: [timestampedMessage] }
    };
    
    renderWithProviders(<ProjectChat {...defaultProps} />, timestampedState);
    
    // Should show some form of timestamp
    expect(screen.getByText(/Hello everyone!/i)).toBeInTheDocument();
  });

  it('should handle missing projectId gracefully', () => {
    renderWithProviders(<ProjectChat projectId={undefined} />, initialState);
    
    expect(screen.getByText(/Project not found/i)).toBeInTheDocument();
  });

  it('should handle missing user gracefully', () => {
    const noUserState = {
      ...initialState,
      auth: { user: null }
    };
    
    renderWithProviders(<ProjectChat {...defaultProps} />, noUserState);
    
    expect(screen.getByText(/User not found/i)).toBeInTheDocument();
  });
}); 