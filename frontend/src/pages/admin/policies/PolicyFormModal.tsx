import React from 'react';
import { z } from 'zod';
import FormDialog from '@/components/kit/FormDialog';
import type { Field } from '@/components/kit/AutoForm';
import { useList } from '@/hooks/useList';
import { attempt } from '@/lib/attempt';
import { options } from '@/lib/format';
import { createAdminPolicy, fetchAdminUsers, updateAdminPolicy } from '@/services/portalService';
import type { AdminPolicy } from './PolicyModal';

const amounts = z.object({
  premium: z.number({ required_error: 'Premium is required' }).min(0, 'Premium must be positive'),
  coverage: z.number({ required_error: 'Coverage is required' }).min(1000, 'Coverage must be at least $1,000'),
  deductible: z.number({ required_error: 'Deductible is required' }).min(0, 'Deductible must be positive'),
  description: z.string().min(1, 'Description is required'),
});
const newPolicy = amounts
  .extend({
    type: z.string().min(1, 'Choose a type'),
    clientId: z.string().min(1, 'Choose a client'),
    startDate: z.string().min(1, 'Start date is required'),
    endDate: z.string().min(1, 'End date is required'),
  })
  .refine((p) => p.endDate > p.startDate, { message: 'End date must be after the start date', path: ['endDate'] });

interface Props {
  policy: Partial<AdminPolicy>;
  onClose: () => void;
  onSaved: () => unknown;
}

// Module level so useList keeps a stable loader; only new policies need the client list.
const loadClients = async () => (await fetchAdminUsers()).filter((u) => u.role === 'CLIENT');
const loadNone = async (): Promise<Awaited<ReturnType<typeof loadClients>>> => [];

const PolicyFormModal: React.FC<Props> = ({ policy, onClose, onSaved }) => {
  const creating = !policy.id;
  const { items: clients } = useList(creating ? loadClients : loadNone, 'clients');
  const isNew = () => creating;
  const fields: Field[] = [
    { name: 'clientId', label: 'Client', type: 'select', required: true, show: isNew, options: clients.map((c) => [c.id, `${c.firstName} ${c.lastName} (${c.email})`]) },
    { name: 'type', label: 'Policy type', type: 'select', required: true, show: isNew, options: options(['AUTO', 'HOME', 'LIFE', 'HEALTH', 'OTHER']) },
    { name: 'premium', label: 'Annual premium ($)', type: 'number', required: true },
    { name: 'coverage', label: 'Coverage ($)', type: 'number', required: true },
    { name: 'deductible', label: 'Deductible ($)', type: 'number', required: true },
    { name: 'startDate', label: 'Start date', type: 'date', required: true, show: isNew },
    { name: 'endDate', label: 'End date', type: 'date', required: true, show: isNew },
    { name: 'description', label: 'Description', type: 'textarea', required: true, wide: true },
  ];

  const save = async ({ premium, clientId, type, ...rest }: any) => {
    const body = { ...rest, premiumAmount: premium };
    const saved = await attempt(
      async () => {
        await (creating
          ? createAdminPolicy({ ...body, userId: clientId, policyType: type })
          : updateAdminPolicy(policy.id as string, body));
        await onSaved();
      },
      creating ? 'Policy created' : 'Policy updated',
      'Policy not saved'
    );
    if (saved) onClose();
  };

  const { premium, coverage, deductible, description = '' } = policy;
  return (
    <FormDialog
      title={creating ? 'Create Policy' : `Edit ${policy.policyNumber}`}
      fields={fields}
      schema={creating ? newPolicy : amounts}
      values={{ premium, coverage, deductible, description, ...(creating && { clientId: '', type: '', startDate: '', endDate: '' }) }}
      onSubmit={save}
      onCancel={onClose}
      submitText={creating ? 'Create Policy' : 'Save Changes'}
    />
  );
};

export default PolicyFormModal;
