import React from 'react';
import { cn } from '@/lib/utils';
import './FormLabel.css';

export interface FormLabelProps extends React.LabelHTMLAttributes<HTMLLabelElement> {
  required?: boolean;
  disabled?: boolean;
}

const FormLabel: React.FC<FormLabelProps> = ({
  className,
  required,
  disabled,
  children,
  ...props
}) => {
  return (
    <label
      className={cn(
        'form-label-label',
        {
          'form-label-label-2': !disabled,
          'form-label-label-3': disabled,
        },
        className
      )}
      {...props}
    >
      {children}
      {required && (
        <span className="form-label-span" aria-label="required">
          *
        </span>
      )}
    </label>
  );
};

export default FormLabel;