import React, { createContext, useContext, useEffect, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import { useAuth } from './AuthContext.tsx';

interface SocketContextType {
  socket: Socket | null;
  isConnected: boolean;
  joinProject: (projectId: string) => void;
  leaveProject: (projectId: string) => void;
  joinUser: (userId: string) => void;
  leaveUser: (userId: string) => void;
}

const SocketContext = createContext<SocketContextType | undefined>(undefined);

export const useSocket = () => {
  const context = useContext(SocketContext);
  if (context === undefined) {
    throw new Error('useSocket must be used within a SocketProvider');
  }
  return context;
};

interface SocketProviderProps {
  children: React.ReactNode;
}

export const SocketProvider: React.FC<SocketProviderProps> = ({ children }) => {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const { user } = useAuth();

  useEffect(() => {
    let newSocket: Socket | null = null;

    if (user) {
      newSocket = io(`${process.env.REACT_APP_WS_URL}`, {
        auth: {
          token: localStorage.getItem('token')
        }
      });

      newSocket.on('connect', () => {
        setIsConnected(true);
        
        // Join user room when connected
        if (user.id) {
          newSocket?.emit('join-user', user.id);
        }
      });

      newSocket.on('disconnect', () => {
        setIsConnected(false);
      });

      newSocket.on('connect_error', (error) => {
        console.error('Socket connection error:', error);
        setIsConnected(false);
      });

      setSocket(newSocket);
    } else {
      setSocket(null);
      setIsConnected(false);
    }

    // Cleanup function - closes socket when component unmounts or user changes
    return () => {
      if (newSocket) {
        newSocket.close();
      }
    };
  }, [user]); // Only depend on user to prevent infinite loops

  const joinProject = (projectId: string) => {
    if (socket && isConnected) {
      socket.emit('join-project', projectId);
    }
  };

  const leaveProject = (projectId: string) => {
    if (socket && isConnected) {
      socket.emit('leave-project', projectId);
    }
  };

  const joinUser = (userId: string) => {
    if (socket && isConnected) {
      socket.emit('join-user', userId);
    }
  };

  const leaveUser = (userId: string) => {
    if (socket && isConnected) {
      socket.emit('leave-user', userId);
    }
  };

  const value: SocketContextType = {
    socket,
    isConnected,
    joinProject,
    leaveProject,
    joinUser,
    leaveUser,
  };

  return (
    <SocketContext.Provider value={value}>
      {children}
    </SocketContext.Provider>
  );
}; 