import React from 'react';
import FormDialog from '@/components/kit/FormDialog';
import type { Field } from '@/components/kit/AutoForm';
import { useList } from '@/hooks/useList';
import { claimSchemas } from '@/lib/validations';
import { attempt } from '@/lib/attempt';
import { day } from '@/lib/format';
import { fetchPolicyOptions, submitClaim } from '@/services/portalService';

const CLAIM_TYPES: Record<string, string[]> = {
  AUTO: ['Collision', 'Comprehensive', 'Liability', 'Uninsured Motorist', 'Personal Injury'],
  HOME: ['Fire Damage', 'Water Damage', 'Theft', 'Storm Damage', 'Vandalism', 'Personal Property'],
  LIFE: ['Death Benefit', 'Terminal Illness', 'Accidental Death'],
  OTHER: ['Accident', 'Illness', 'Property Damage', 'Liability', 'Theft', 'Other'],
  HEALTH: ['Medical Treatment', 'Prescription Drugs', 'Emergency Care', 'Preventive Care', 'Mental Health'],
};

const NewClaimModal: React.FC<{ onClose: () => void; onFiled: () => unknown }> = ({ onClose, onFiled }) => {
  const { items: policies } = useList(fetchPolicyOptions, 'your policies');
  const typeOf = (id: string) => policies.find((p) => p.id === id)?.type ?? '';
  const isAuto = (values: Record<string, any>) => typeOf(values.policyId) === 'AUTO';

  const fields: Field[] = [
    { name: 'policyId', label: 'Policy', type: 'select', required: true, wide: true, options: policies.map((p) => [p.id, `${p.number} - ${p.description}`]) },
    { name: 'type', label: 'Claim type', type: 'select', required: true, options: (v) => (CLAIM_TYPES[typeOf(v.policyId)] ?? []).map((t) => [t, t]) },
    { name: 'incidentDate', label: `Date of incident (not after ${day(new Date().toISOString())})`, type: 'date', required: true },
    { name: 'location', label: 'Location of incident', wide: true },
    { name: 'description', label: 'What happened?', type: 'textarea', required: true, wide: true },
    { name: 'estimatedAmount', label: 'Estimated damage ($)', type: 'number' },
    { name: 'policeReportNumber', label: 'Police report number', show: isAuto },
    { name: 'witnesses', label: 'Witnesses', type: 'textarea', wide: true, show: isAuto },
  ];

  const submit = async (data: any) => {
    const details = [
      `${data.type}: ${data.description}`,
      data.estimatedAmount && `Estimated damage: $${data.estimatedAmount}`,
      data.policeReportNumber && `Police report: ${data.policeReportNumber}`,
      data.witnesses && `Witnesses: ${data.witnesses}`,
    ];
    const filed = await attempt(
      async () => {
        await submitClaim({
          policyId: data.policyId,
          incidentDate: data.incidentDate,
          incidentLocation: data.location || 'Not specified',
          description: details.filter(Boolean).join('\n'),
        });
        await onFiled();
      },
      'Claim filed',
      'Claim not submitted'
    );
    if (filed) onClose();
  };

  return (
    <FormDialog
      title="File New Claim"
      fields={fields}
      schema={claimSchemas.newClaim}
      values={{ policyId: '', type: '', incidentDate: '', location: '', description: '' }}
      onSubmit={submit}
      onCancel={onClose}
      submitText="Submit Claim"
    />
  );
};

export default NewClaimModal;
