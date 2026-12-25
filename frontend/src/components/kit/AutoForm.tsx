import React from 'react';
import { DefaultValues, FieldValues, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import type { ZodTypeAny } from 'zod';
import Button from '@/components/common/Button';
import FieldControl, { Field } from './FieldControl';

export type { Field };

export interface AutoFormProps {
  fields: Field[];
  schema?: ZodTypeAny;
  values?: DefaultValues<FieldValues>;
  onSubmit: (data: any) => unknown;
  submitText: string;
  onCancel?: () => void;
  columns?: 1 | 2;
  disabled?: boolean;
  /** Extra content shown under the fields. */
  extra?: (values: FieldValues) => React.ReactNode;
}

/** Builds a validated form from a list of field descriptions. */
const AutoForm: React.FC<AutoFormProps> = ({
  fields,
  schema,
  values,
  onSubmit,
  submitText,
  onCancel,
  columns = 2,
  disabled,
  extra,
}) => {
  const form = useForm<FieldValues>({ resolver: schema && zodResolver(schema), defaultValues: values });
  const current = form.watch();
  const { errors, isSubmitting } = form.formState;

  return (
    <form onSubmit={form.handleSubmit((data) => onSubmit(data))} className="space-y-5" noValidate>
      <div className={`grid grid-cols-1 gap-4 ${columns === 2 ? 'md:grid-cols-2' : ''}`}>
        {fields
          .filter((field) => !field.show || field.show(current))
          .map((field) => (
            <FieldControl
              key={field.name}
              field={field}
              values={current}
              register={form.register}
              error={errors[field.name]?.message as string | undefined}
              disabled={disabled}
            />
          ))}
      </div>
      {extra?.(current)}
      {!disabled && (
        <div className="flex flex-wrap justify-end gap-3">
          {onCancel && (
            <Button type="button" variant="outline" onClick={onCancel}>
              Cancel
            </Button>
          )}
          <Button type="submit" loading={isSubmitting} className={onCancel ? '' : 'w-full'}>
            {submitText}
          </Button>
        </div>
      )}
    </form>
  );
};

export default AutoForm;
