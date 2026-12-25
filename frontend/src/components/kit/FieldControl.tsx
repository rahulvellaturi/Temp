import React from 'react';
import { FieldValues, UseFormRegister } from 'react-hook-form';
import { FormField, FormInput } from '@/components/common/Form';
import type { Option } from '@/lib/format';
import Select from './Select';
import './FieldControl.css';

export interface Field {
  name: string;
  label: React.ReactNode;
  type?: 'text' | 'email' | 'tel' | 'number' | 'date' | 'password' | 'file' | 'select' | 'textarea' | 'checkbox';
  options?: Option[] | ((values: FieldValues) => Option[]);
  placeholder?: string;
  hint?: string;
  required?: boolean;
  wide?: boolean;
  autoComplete?: string;
  /** Store the value as a number (always on for number inputs). */
  numeric?: boolean;
  locked?: boolean;
  show?: (values: FieldValues) => boolean;
}

interface Props {
  field: Field;
  values: FieldValues;
  register: UseFormRegister<FieldValues>;
  error?: string;
  disabled?: boolean;
}

const FieldControl: React.FC<Props> = ({ field, values, register, error, disabled }) => {
  const { name, label, type = 'text', options = [], hint, required, wide, placeholder, autoComplete, numeric, locked } = field;
  const span = wide ? 'field-control-span' : '';
  const input = register(name, numeric || type === 'number'
    ? { setValueAs: (v) => (v === '' || v === undefined ? undefined : Number(v)) }
    : {});

  if (type === 'checkbox') {
    return (
      <div className={span}>
        <label className="field-control-label">
          <input type="checkbox" className="field-control-input" disabled={disabled} {...input} />
          <span>{label}</span>
        </label>
        {error && <p className="field-control-p">{error}</p>}
      </div>
    );
  }

  const shared = { id: name, placeholder, disabled: disabled || locked, ...input };
  return (
    <FormField label={label as string} htmlFor={name} error={error} required={required} description={hint} className={span}>
      {type === 'select' ? (
        <Select {...shared} options={typeof options === 'function' ? options(values) : options} placeholder={placeholder ?? 'Select...'} />
      ) : type === 'textarea' ? (
        <textarea rows={3} className="field-control-textarea" {...shared} />
      ) : (
        <FormInput
          {...shared}
          type={type}
          variant={type === 'password' ? 'password' : 'default'}
          autoComplete={autoComplete}
          error={!!error}
        />
      )}
    </FormField>
  );
};

export default FieldControl;
