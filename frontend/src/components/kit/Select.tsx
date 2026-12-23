import React, { forwardRef } from 'react';
import type { Option } from '@/lib/format';

interface Props extends React.SelectHTMLAttributes<HTMLSelectElement> {
  options: Option[];
  placeholder?: string;
}

const Select = forwardRef<HTMLSelectElement, Props>(({ options, placeholder, className = '', ...props }, ref) => (
  <select
    ref={ref}
    className={`w-full rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary disabled:opacity-60 ${className}`}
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
