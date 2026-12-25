import React from 'react';
import FormDialog from '@/components/kit/FormDialog';
import { paymentSchemas } from '@/lib/validations';
import { toast } from '@/components/ui/toaster';
import type { Option } from '@/lib/format';

export interface SavedCard {
  id: string;
  nickname: string;
  lastFour: string;
  expires: string;
}

const numbers = (from: number, count: number): Option[] =>
  Array.from({ length: count }, (_, i) => [String(from + i), String(from + i)]);

/** Cards live in page memory only; there is no payment gateway to store them. */
const AddCardModal: React.FC<{ onClose: () => void; onAdd: (card: SavedCard) => void }> = ({ onClose, onAdd }) => (
  <FormDialog
    title="Add Payment Method"
    fields={[
      { name: 'cardNumber', label: 'Card number', required: true, wide: true, placeholder: '4242424242424242' },
      { name: 'expiryMonth', label: 'Expiry month', type: 'select', numeric: true, required: true, options: numbers(1, 12) },
      { name: 'expiryYear', label: 'Expiry year', type: 'select', numeric: true, required: true, options: numbers(new Date().getFullYear(), 20) },
      { name: 'cvv', label: 'Security code (CVV)', type: 'password', required: true },
      { name: 'cardholderName', label: 'Cardholder name', required: true },
      { name: 'nickname', label: 'Nickname', wide: true, hint: 'This card is kept only until you reload the page.' },
    ]}
    schema={paymentSchemas.addPaymentMethod}
    values={{ cardNumber: '', cvv: '', cardholderName: '', nickname: '' }}
    onSubmit={(data) => {
      const lastFour = String(data.cardNumber).slice(-4);
      onAdd({
        id: `pm-${Date.now()}`,
        nickname: data.nickname || `Card ending ${lastFour}`,
        lastFour,
        expires: `${data.expiryMonth}/${data.expiryYear}`,
      });
      toast.success('Payment method added');
      onClose();
    }}
    onCancel={onClose}
    submitText="Add Payment Method"
  />
);

export default AddCardModal;
