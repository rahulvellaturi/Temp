import React from 'react';
import { z } from 'zod';
import FormDialog from '@/components/kit/FormDialog';
import { api } from '@/lib/api';
import { attempt } from '@/lib/attempt';
import { options } from '@/lib/format';

const schema = z.object({
  product: z.string().min(1, 'Choose a type of cover'),
  details: z.string().min(10, 'Tell us a little more'),
});

const QuoteModal: React.FC<{ onClose: () => void }> = ({ onClose }) => (
  <FormDialog
    title="Request a Quote"
    columns={1}
    fields={[
      { name: 'product', label: 'Type of cover', type: 'select', required: true, options: options(['AUTO', 'HOME', 'LIFE', 'HEALTH', 'OTHER']) },
      { name: 'details', label: 'What should be covered?', type: 'textarea', required: true },
    ]}
    schema={schema}
    values={{ product: '', details: '' }}
    onSubmit={async (data) => {
      if (await attempt(() => api.post('/policies/quote-requests', data), 'Quote requested', 'Request not sent')) onClose();
    }}
    onCancel={onClose}
    submitText="Send Request"
  />
);

export default QuoteModal;
