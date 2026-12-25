import React, { forwardRef, useState } from 'react';
import { cn } from '@/lib/utils';
import { Eye, EyeOff, Search, X } from 'lucide-react';
import './FormInput.css';

export interface FormInputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size'> {
  variant?: 'default' | 'search' | 'password';
  size?: 'sm' | 'md' | 'lg';
  error?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  clearable?: boolean;
  onClear?: () => void;
  loading?: boolean;
}

const FormInput = forwardRef<HTMLInputElement, FormInputProps>(
  (
    {
      className,
      variant = 'default',
      size = 'md',
      type = 'text',
      error,
      leftIcon,
      rightIcon,
      clearable,
      onClear,
      loading,
      disabled,
      value,
      ...props
    },
    ref
  ) => {
    const [showPassword, setShowPassword] = useState(false);
    const [internalType, setInternalType] = useState(type);

    // Handle password visibility toggle
    React.useEffect(() => {
      if (variant === 'password') {
        setInternalType(showPassword ? 'text' : 'password');
      } else {
        setInternalType(type);
      }
    }, [variant, showPassword, type]);

    const sizeClasses = {
      sm: 'form-input-size-classes',
      md: 'form-input-size-classes-2',
      lg: 'form-input-size-classes-3',
    };

    const baseClasses = cn(
      'form-input-base-classes',
      'form-input-base-classes-2',
      'form-input-base-classes-3',
      'form-input-base-classes-4',
      'form-input-base-classes-5',
      sizeClasses[size],
      {
        'form-input-base-classes-6': !error,
        'form-input-base-classes-7': error,
        'form-input-base-classes-8': leftIcon || variant === 'search',
        'form-input-base-classes-9': rightIcon || clearable || variant === 'password' || loading,
      },
      className
    );

    const handleClear = () => {
      if (onClear) {
        onClear();
      }
    };

    const togglePasswordVisibility = () => {
      setShowPassword(!showPassword);
    };

    return (
      <div className="form-input-div">
        {/* Left Icon */}
        {(leftIcon || variant === 'search') && (
          <div className="form-input-div-2">
            {leftIcon || (variant === 'search' && <Search className="form-input-search" />)}
          </div>
        )}

        {/* Input */}
        <input
          type={internalType}
          className={baseClasses}
          ref={ref}
          disabled={disabled || loading}
          value={value}
          {...props}
        />

        {/* Right Icons */}
        <div className="form-input-div-3">
          {/* Loading Spinner */}
          {loading && (
            <div className="form-input-div-4" />
          )}

          {/* Clear Button */}
          {clearable && value && !loading && (
            <button
              type="button"
              onClick={handleClear}
              className="form-input-button"
              tabIndex={-1}
            >
              <X className="form-input-search" />
            </button>
          )}

          {/* Password Toggle */}
          {variant === 'password' && !loading && (
            <button
              type="button"
              onClick={togglePasswordVisibility}
              className="form-input-button"
              tabIndex={-1}
            >
              {showPassword ? <EyeOff className="form-input-search" /> : <Eye className="form-input-search" />}
            </button>
          )}

          {/* Custom Right Icon */}
          {rightIcon && !loading && !clearable && variant !== 'password' && (
            <div className="form-input-div-5">
              {rightIcon}
            </div>
          )}
        </div>
      </div>
    );
  }
);

FormInput.displayName = 'FormInput';

export default FormInput;