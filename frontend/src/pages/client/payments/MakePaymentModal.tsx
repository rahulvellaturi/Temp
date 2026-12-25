import React from 'react';
import Button from '@/components/common/Button';
import FormDialog from '@/components/kit/FormDialog';
import { api } from '@/lib/api';
import { paymentSchemas } from '@/lib/validations';
import { attempt } from '@/lib/attempt';
import { money } from '@/lib/format';
import { fetchPolicyOptions, submitPayment } from '@/services/portalService';
import type { SavedCard } from './AddCardModal';

export interface PayDraft {
  policyId?: string;
  amount?: number;
}

interface Props {
  draft: PayDraft;
  policies: Awaited<ReturnType<typeof fetchPolicyOptions>>;
  cards: SavedCard[];
  onAddCard: () => void;
  onClose: () => void;
  onPaid: () => unknown;
}

const MakePaymentModal: React.FC<Props> = ({ draft, policies, cards, onAddCard, onClose, onPaid }) => {
  const [checkout, setCheckout] = React.useState(false);
  React.useEffect(() => {
    api.get('/payments/config').then((r) => setCheckout(r.data.checkout)).catch(() => undefined);
  }, []);

  const pay = async ({ policyId, amount, paymentMethodId }: any) => {
    if (checkout) {
      await attempt(async () => {
        window.location.assign((await api.post('/payments/checkout', { policyId, amount })).data.url);
      }, 'Opening secure checkout', 'Checkout failed');
      return;
    }
    const paid = await attempt(
      async () => {
        await submitPayment({ policyId, amount, paymentMethodToken: paymentMethodId });
        await onPaid();
      },
      'Payment processed',
      'Payment failed'
    );
    if (paid) onClose();
  };

  return (
    <FormDialog
      key={cards.length}
      title="Make Payment"
      columns={1}
      fields={[
        { name: 'policyId', label: 'Policy', type: 'select', required: true, options: policies.map((p) => [p.id, `${p.number} (balance ${money(p.balance)})`]) },
        { name: 'amount', label: 'Amount ($)', type: 'number', required: true },
        { name: 'paymentMethodId', label: 'Payment method', type: 'select', required: !checkout, show: () => !checkout, options: cards.map((c) => [c.id, `${c.nickname} ••••${c.lastFour}`]) },
      ]}
      schema={checkout ? paymentSchemas.makePayment.omit({ paymentMethodId: true }) : paymentSchemas.makePayment}
      values={{ policyId: draft.policyId ?? '', amount: draft.amount, paymentMethodId: cards[0]?.id ?? '' }}
      onSubmit={pay}
      onCancel={onClose}
      submitText="Process Payment"
    >
      <p className="text-sm text-neutral-500">{checkout ? 'Stripe test mode: use card 4242 4242 4242 4242.' : 'Test mode: no card is charged.'}</p>
      {!checkout && cards.length === 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-md bg-amber-50 p-3 text-sm text-amber-800">
          Add a payment method before paying.
          <Button size="sm" variant="outline" onClick={onAddCard}>Add Method</Button>
        </div>
      )}
    </FormDialog>
  );
};

export default MakePaymentModal;
