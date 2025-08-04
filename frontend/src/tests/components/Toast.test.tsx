import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import Toast from '../../components/Toast';

describe('Toast Component', () => {
  const defaultProps = {
    message: 'Test message',
    type: 'success' as const,
    onClose: jest.fn(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should render success toast with correct message', () => {
    render(<Toast {...defaultProps} />);
    
    expect(screen.getByText('Test message')).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveClass('bg-green-500');
  });

  it('should render error toast with correct styling', () => {
    render(<Toast {...defaultProps} type="error" />);
    
    expect(screen.getByText('Test message')).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveClass('bg-red-500');
  });

  it('should render warning toast with correct styling', () => {
    render(<Toast {...defaultProps} type="warning" />);
    
    expect(screen.getByText('Test message')).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveClass('bg-yellow-500');
  });

  it('should render info toast with correct styling', () => {
    render(<Toast {...defaultProps} type="info" />);
    
    expect(screen.getByText('Test message')).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveClass('bg-blue-500');
  });

  it('should call onClose when close button is clicked', () => {
    const onClose = jest.fn();
    render(<Toast {...defaultProps} onClose={onClose} />);
    
    const closeButton = screen.getByRole('button');
    fireEvent.click(closeButton);
    
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('should call onClose when escape key is pressed', () => {
    const onClose = jest.fn();
    render(<Toast {...defaultProps} onClose={onClose} />);
    
    fireEvent.keyDown(document, { key: 'Escape', code: 'Escape' });
    
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('should auto-close after specified duration', async () => {
    jest.useFakeTimers();
    const onClose = jest.fn();
    
    render(<Toast {...defaultProps} onClose={onClose} duration={3000} />);
    
    expect(onClose).not.toHaveBeenCalled();
    
    // Fast-forward time
    jest.advanceTimersByTime(3000);
    
    await waitFor(() => {
      expect(onClose).toHaveBeenCalledTimes(1);
    });
    
    jest.useRealTimers();
  });

  it('should not auto-close when duration is 0', async () => {
    jest.useFakeTimers();
    const onClose = jest.fn();
    
    render(<Toast {...defaultProps} onClose={onClose} duration={0} />);
    
    // Fast-forward time
    jest.advanceTimersByTime(5000);
    
    expect(onClose).not.toHaveBeenCalled();
    
    jest.useRealTimers();
  });

  it('should render with custom className', () => {
    render(<Toast {...defaultProps} className="custom-class" />);
    
    expect(screen.getByRole('alert')).toHaveClass('custom-class');
  });

  it('should render close button with correct aria-label', () => {
    render(<Toast {...defaultProps} />);
    
    const closeButton = screen.getByRole('button');
    expect(closeButton).toHaveAttribute('aria-label', 'Close notification');
  });

  it('should be focusable and accessible', () => {
    render(<Toast {...defaultProps} />);
    
    const toast = screen.getByRole('alert');
    expect(toast).toHaveAttribute('tabIndex', '0');
  });

  it('should handle long messages', () => {
    const longMessage = 'This is a very long message that should be displayed properly in the toast component without breaking the layout or causing any issues with the rendering';
    render(<Toast {...defaultProps} message={longMessage} />);
    
    expect(screen.getByText(longMessage)).toBeInTheDocument();
  });

  it('should handle empty message', () => {
    render(<Toast {...defaultProps} message="" />);
    
    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('');
  });

  it('should handle special characters in message', () => {
    const specialMessage = 'Test message with special chars: !@#$%^&*()_+-=[]{}|;:,.<>?';
    render(<Toast {...defaultProps} message={specialMessage} />);
    
    expect(screen.getByText(specialMessage)).toBeInTheDocument();
  });

  it('should handle HTML entities in message', () => {
    const htmlMessage = 'Test message with &amp; HTML entities &lt;div&gt;';
    render(<Toast {...defaultProps} message={htmlMessage} />);
    
    expect(screen.getByText(htmlMessage)).toBeInTheDocument();
  });
}); 