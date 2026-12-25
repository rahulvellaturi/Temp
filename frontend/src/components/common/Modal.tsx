import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import Button from './Button';
import './Modal.css';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  children: React.ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl' | '2xl' | 'full';
  showCloseButton?: boolean;
  closeOnBackdrop?: boolean;
  className?: string;
  headerClassName?: string;
  bodyClassName?: string;
  footerClassName?: string;
  footer?: React.ReactNode;
  icon?: React.ReactNode;
}

const Modal: React.FC<ModalProps> = ({
  isOpen,
  onClose,
  title,
  subtitle,
  children,
  size = 'md',
  showCloseButton = true,
  closeOnBackdrop = true,
  className = '',
  headerClassName = '',
  bodyClassName = '',
  footerClassName = '',
  footer,
  icon
}) => {
  // Handle escape key
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener('keydown', handleEscape);
    }

    return () => {
      document.removeEventListener('keydown', handleEscape);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const sizeClasses = {
    sm: 'modal-size-classes',
    md: 'modal-size-classes-2',
    lg: 'modal-size-classes-3',
    xl: 'modal-size-classes-4',
    '2xl': 'modal-size-classes-5',
    full: 'modal-size-classes-6'
  };

  const handleBackdropClick = (e: React.MouseEvent) => {
    if (closeOnBackdrop && e.target === e.currentTarget) {
      onClose();
    }
  };

  return (
    <div 
      className="modal-div backdrop"
      onClick={handleBackdropClick}
    >
      <div className={` modal-div-2 ${sizeClasses[size]} ${className}
      `}>
        {/* Header */}
        {(title || showCloseButton || icon) && (
          <div className={`modal-div-3 ${headerClassName}`}>
            <div className="modal-div-4">
              <div className="modal-div-5">
                {icon && (
                  <div className="modal-div-6">
                    {icon}
                  </div>
                )}
                <div>
                  {title && (
                    <h2 className="modal-h2">
                      {title}
                    </h2>
                  )}
                  {subtitle && (
                    <p className="modal-p">
                      {subtitle}
                    </p>
                  )}
                </div>
              </div>
              {showCloseButton && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={onClose}
                  className="modal-button"
                >
                  <X className="modal-x" />
                </Button>
              )}
            </div>
          </div>
        )}

        {/* Body */}
        <div className={`modal-div-7 ${bodyClassName}`}>
          {children}
        </div>

        {/* Footer */}
        {footer && (
          <div className={`modal-div-8 ${footerClassName}`}>
            {footer}
          </div>
        )}
      </div>
    </div>
  );
};

export default Modal;