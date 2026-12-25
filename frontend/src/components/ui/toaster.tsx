import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useAppDispatch, useAppSelector } from '@/hooks/useAppDispatch';
import store from '@/store';
import { addNotification, removeNotification } from '@/store/slices/uiSlice';
import { X, CheckCircle, XCircle, AlertTriangle, Info } from 'lucide-react';
import './toaster.css';

// Toast item interface
interface ToastItem {
  id: string;
  type: 'success' | 'error' | 'warning' | 'info';
  title: string;
  message?: string;
  duration?: number;
  timestamp: number;
  isVisible?: boolean;
  isRemoving?: boolean;
}

// Toast component for individual toast items
const Toast: React.FC<{
  toast: ToastItem;
  onRemove: (id: string) => void;
}> = ({ toast, onRemove }) => {
  const [isVisible, setIsVisible] = useState(false);
  const [isRemoving, setIsRemoving] = useState(false);
  // Animation effect on mount
  useEffect(() => {
    const timer = setTimeout(() => setIsVisible(true), 10);
    return () => clearTimeout(timer);
  }, []);

  // Auto-remove after duration
  useEffect(() => {
    if (toast.duration && toast.duration > 0) {
      const timer = setTimeout(() => {
        handleRemove();
      }, toast.duration);
      return () => clearTimeout(timer);
    }
  }, [toast.duration, toast.id]);

  const handleRemove = () => {
    setIsRemoving(true);
    setTimeout(() => {
      onRemove(toast.id);
    }, 300); // Animation duration
  };

  const getIcon = () => {
    switch (toast.type) {
      case 'success':
        return <CheckCircle className="toaster-check-circle" />;
      case 'error':
        return <XCircle className="toaster-xcircle" />;
      case 'warning':
        return <AlertTriangle className="toaster-alert-triangle" />;
      case 'info':
        return <Info className="toaster-info" />;
      default:
        return <Info className="toaster-info-2" />;
    }
  };

  return (
    <div
      className={`toast-item ${
        isVisible && !isRemoving 
          ? 'toast-item-visible' 
          : 'toast-item-exit'
      }`}
    >
      <div className={`toast-wrapper toast-${toast.type}`}>
        <div className="toast-content">
          <div className="toast-main">
            <div className="toast-icon-container">
              {getIcon()}
            </div>
            <div className="toast-body">
              <p className="toast-title">
                {toast.title}
              </p>
              {toast.message && (
                <p className="toast-message">
                  {toast.message}
                </p>
              )}
            </div>
            <div className="toast-close-container">
              <button
                className="toast-close-button"
                onClick={handleRemove}
                aria-label="Close notification"
              >
                <X className="toast-close-icon" />
              </button>
            </div>
          </div>
        </div>
        
        {/* Progress bar for timed toasts */}
        {toast.duration && toast.duration > 0 && (
          <div className="toast-progress-container">
            <div className={`toast-progress-bar toast-progress-${toast.type} toaster-div`} />
          </div>
        )}
      </div>
    </div>
  );
};

// Main Toaster component
export function Toaster() {
  const dispatch = useAppDispatch();
  const notifications = useAppSelector((state) => state.ui.notifications);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [container, setContainer] = useState<HTMLElement | null>(null);

  // Create or get toast container
  useEffect(() => {
    let toastContainer = document.getElementById('toast-container');
    
    if (!toastContainer) {
      toastContainer = document.createElement('div');
      toastContainer.id = 'toast-container';
      toastContainer.className = 'toast-container';
      document.body.appendChild(toastContainer);
    }
    
    setContainer(toastContainer);

    return () => {
      // Cleanup on unmount
      const existingContainer = document.getElementById('toast-container');
      if (existingContainer && existingContainer.childNodes.length === 0) {
        document.body.removeChild(existingContainer);
      }
    };
  }, []);

  // Sync Redux notifications with local toast state
  useEffect(() => {
    setToasts(notifications.map(notification => ({
      ...notification,
      isVisible: true,
      isRemoving: false,
    })));
  }, [notifications]);

  // Handle toast removal
  const handleRemoveToast = (id: string) => {
    dispatch(removeNotification(id));
  };

  // Clear all toasts
  const clearAllToasts = () => {
    notifications.forEach(notification => {
      dispatch(removeNotification(notification.id));
    });
  };

  if (!container || toasts.length === 0) {
    return null;
  }

  return createPortal(
    <div className="toaster-div-2 toast-container">
    <div className="toast-list">
      {/* Clear all button when multiple toasts */}
      {toasts.length > 2 && (
        <div className="toast-clear-all-container">
          <button
            onClick={clearAllToasts}
            className="toast-clear-all-button"
          >
            Clear All ({toasts.length})
          </button>
        </div>
      )}
      
      {/* Toast list */}
      <div className="toast-list-scrollable">
        {toasts.map((toast) => (
          <Toast
            key={toast.id}
            toast={toast}
            onRemove={handleRemoveToast}
          />
        ))}
      </div>
    </div>
    </div>,
    container
  );
}

const dispatchToast = (
  type: 'success' | 'error' | 'warning' | 'info',
  title: string,
  message?: string,
  duration?: number
) => {
  store.dispatch(addNotification({ type, title, message, duration }));
};

// How long each kind stays; the progress bar times in toaster.css match these
// Toast utility functions for easy usage outside React components
export const toast = {
  success: (title: string, message?: string) => {
    dispatchToast('success', title, message, 5000);
  },

  error: (title: string, message?: string) => {
    dispatchToast('error', title, message, 7000);
  },

  warning: (title: string, message?: string) => {
    dispatchToast('warning', title, message, 6000);
  },

  info: (title: string, message?: string) => {
    dispatchToast('info', title, message, 5000);
  },
};

export default Toaster;