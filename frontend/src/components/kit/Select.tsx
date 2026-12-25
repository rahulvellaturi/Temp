import React, { forwardRef } from 'react';
import type { Option } from '@/lib/format';
import './Select.css';

interface Props extends React.SelectHTMLAttributes<HTMLSelectElement> {
  options: Option[];
  placeholder?: string;
}

const Select = forwardRef<HTMLSelectElement, Props>(({ options, placeholder, className = '', ...props }, ref) => (
  <select
    ref={ref}
    className={`select ${className}`}
    {...props}
  >
    {placeholder !== undefined && <option value="">{placeholder}</option>}
    {options.map(([value, text]) => (
      <option key={value} value={value}>
        {text}
      </option>
    ))}
  </select>
));

export default Select;
