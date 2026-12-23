import React from 'react';
import Dialog from './Dialog';
import AutoForm, { AutoFormProps } from './AutoForm';

type Props = AutoFormProps & { title: string; onCancel: () => void; children?: React.ReactNode };

const FormDialog: React.FC<Props> = ({ title, children, ...form }) => (
  <Dialog title={title} onClose={form.onCancel}>
    {children}
    <AutoForm {...form} />
  </Dialog>
);

export default FormDialog;
