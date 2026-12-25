import React from 'react';
import FormDialog from '@/components/kit/FormDialog';
import { paymentSchemas } from '@/lib/validations';
import { attempt } from '@/lib/attempt';
import { addPaymentMethod } from '@/services/portalService';
import type { Option } from '@/lib/format';

export interface SavedCard {
  id: string;
  nickname: string;
  lastFour: string;
  expires: string;
}

const numbers = (from: number, count: number): Option[] =>
  Array.from({ length: count }, (_, i) => [String(from + i), String(from + i)]);

/** Only the last four digits and expiry are saved; there is no payment gateway to charge yet. */
const AddCardModal: React.FC<{ onClose: () => void; onAdd: () => unknown }> = ({ onClose, onAdd }) => (
  <FormDialog
    title="Add Payment Method"
    fields={[
      { name: 'cardNumber', label: 'Card number', required: true, wide: true, placeholder: '4242424242424242' },
      { name: 'expiryMonth', label: 'Expiry month', type: 'select', numeric: true, required: true, options: numbers(1, 12) },
      { name: 'expiryYear', label: 'Expiry year', type: 'select', numeric: true, required: true, options: numbers(new Date().getFullYear(), 20) },
      { name: 'cvv', label: 'Security code (CVV)', type: 'password', required: true },
      { name: 'cardholderName', label: 'Cardholder name', required: true },
      { name: 'nickname', label: 'Nickname', wide: true },
    ]}
    schema={paymentSchemas.addPaymentMethod}
    values={{ cardNumber: '', cvv: '', cardholderName: '', nickname: '' }}
    onSubmit={async (data: any) => {
      const lastFour = String(data.cardNumber).replace(/\D/g, '').slice(-4);
      const saved = await attempt(
        async () => {
          await addPaymentMethod({
            nickname: data.nickname || `Card ending ${lastFour}`,
            lastFour,
            expiryMonth: Number(data.expiryMonth),
            expiryYear: Number(data.expiryYear),
          });
          await onAdd();
        },
        'Payment method added',
        'Card not saved'
      );
      if (saved) onClose();
    }}
    onCancel={onClose}
    submitText="Add Payment Method"
  />
);

export default AddCardModal;
