import React from 'react';
import { cn } from '@/lib/utils';
import { AlertCircle } from 'lucide-react';
import './FormError.css';

export interface FormErrorProps {
  message: string;
  className?: string;
  showIcon?: boolean;
}

const FormError: React.FC<FormErrorProps> = ({
  message,
  className,
  showIcon = true,
}) => {
  if (!message) return null;

  return (
    <div className={cn('form-error-div', className)}>
      {showIcon && <AlertCircle className="form-error-alert-circle" />}
      <span>{message}</span>
    </div>
  );
};

export default FormError;