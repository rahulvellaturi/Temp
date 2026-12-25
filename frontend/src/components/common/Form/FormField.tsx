import React from 'react';
import { cn } from '@/lib/utils';
import FormLabel from './FormLabel';
import FormError from './FormError';
import './FormField.css';

export interface FormFieldProps {
  children: React.ReactNode;
  label?: string;
  error?: string;
  required?: boolean;
  description?: string;
  className?: string;
  labelClassName?: string;
  errorClassName?: string;
  disabled?: boolean;
  htmlFor?: string;
}

const FormField: React.FC<FormFieldProps> = ({
  children,
  label,
  error,
  required,
  description,
  className,
  labelClassName,
  errorClassName,
  disabled,
  htmlFor,
}) => {
  return (
    <div className={cn('form-field-div', className)}>
      {label && (
        <FormLabel
          htmlFor={htmlFor}
          required={required}
          disabled={disabled}
          className={labelClassName}
        >
          {label}
        </FormLabel>
      )}
      
      {description && (
        <p className="form-field-p">
          {description}
        </p>
      )}
      
      <div className="form-field-div-2">
        {children}
      </div>
      
      {error && (
        <FormError
          message={error}
          className={errorClassName}
        />
      )}
    </div>
  );
};

export default FormField;