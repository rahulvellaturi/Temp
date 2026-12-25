import React, { useState } from 'react';
import { Banknote, Clock, CreditCard, Download, Eye, Plus, Receipt, RefreshCw } from 'lucide-react';
import PageHeader from '@/components/common/PageHeader';
import Card from '@/components/common/Card';
import Button from '@/components/common/Button';
import StatusBadge from '@/components/common/StatusBadge';
import StatGrid from '@/components/kit/StatGrid';
import FilterBar from '@/components/kit/FilterBar';
import Table from '@/components/kit/Table';
import PageLoader from '@/components/kit/PageLoader';
import { useList } from '@/hooks/useList';
import { useFilter } from '@/hooks/useFilter';
import { day, money, options } from '@/lib/format';
import { api } from '@/lib/api';
import { attempt } from '@/lib/attempt';
import { fetchClientPayments, fetchPaymentMethods, fetchPolicyOptions, removePaymentMethod } from '@/services/portalService';
import PaymentModal, { ClientPayment, downloadReceipt } from './payments/PaymentModal';
import MakePaymentModal, { PayDraft } from './payments/MakePaymentModal';
import AddCardModal, { SavedCard } from './payments/AddCardModal';

const Payments: React.FC = () => {
  const { items, loading, reload } = useList<ClientPayment>(fetchClientPayments, 'your payments');
  const { items: policies, reload: reloadPolicies } = useList(fetchPolicyOptions, 'your balances');
  const { items: cards, reload: reloadCards } = useList<SavedCard>(fetchPaymentMethods, 'your cards');
  const [selected, setSelected] = useState<ClientPayment | null>(null);
  const [draft, setDraft] = useState<PayDraft | null>(null);
  const [addingCard, setAddingCard] = useState(false);
  const { rows, bar } = useFilter(items, (p) => `${p.paymentNumber} ${p.policyNumber} ${p.description}`, [
    { label: 'Status', options: options(['PENDING', 'OVERDUE', 'PROCESSING', 'COMPLETED', 'FAILED', 'REFUNDED']), value: (p) => p.status },
  ]);
  const month = new Date().toISOString().slice(0, 7);
  const paidThisMonth = items.filter((p) => p.paidDate?.startsWith(month)).reduce((sum, p) => sum + p.amount, 0);
  const due = policies.filter((p) => p.balance > 0);

  // Back from Stripe: record the payment, then drop the id from the address
  React.useEffect(() => {
    const id = new URLSearchParams(window.location.search).get('session_id');
    if (!id) return;
    window.history.replaceState(null, '', window.location.pathname);
    attempt(async () => {
      await api.post(`/payments/checkout/${encodeURIComponent(id)}/confirm`);
      await Promise.all([reload(), reloadPolicies()]);
    }, 'Payment processed', 'Payment not confirmed');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (loading) return <PageLoader />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Billing & Payments"
        description="Manage your payments and billing information"
        actions={
          <div className="flex flex-wrap gap-3">
            <Button variant="outline" onClick={() => setAddingCard(true)}>
              <CreditCard className="mr-2 h-4 w-4" /> Add Payment Method
            </Button>
            <Button onClick={() => setDraft({})}>
              <Plus className="mr-2 h-4 w-4" /> Make Payment
            </Button>
          </div>
        }
      />
      <StatGrid
        stats={[
          { label: 'Records', value: items.length, icon: Receipt, color: 'text-blue-500' },
          { label: 'Awaiting payment', value: items.filter((p) => p.status === 'PENDING' || p.status === 'OVERDUE').length, icon: Clock, color: 'text-yellow-500' },
          { label: 'Paid this month', value: money(paidThisMonth), icon: Banknote, color: 'text-green-500' },
          { label: 'Outstanding', value: money(due.reduce((sum, p) => sum + p.balance, 0)), icon: RefreshCw, color: 'text-red-500' },
        ]}
      />
      {due.length > 0 && (
        <Card title="Outstanding balances">
          {due.map((policy) => (
            <div key={policy.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-100 py-2">
              <span>{policy.description} <span className="text-sm text-neutral-500">{policy.number}</span></span>
              <span className="flex items-center gap-3 font-semibold">
                {money(policy.balance)}
                <Button size="sm" onClick={() => setDraft({ policyId: policy.id, amount: policy.balance })}>Pay Now</Button>
              </span>
            </div>
          ))}
        </Card>
      )}
      {cards.length > 0 && (
        <Card title="Payment methods">
          {cards.map((card) => (
            <div key={card.id} className="flex items-center justify-between gap-2 py-1 text-sm">
              <span>
                <CreditCard className="mr-2 inline h-4 w-4" />
                {card.nickname} ••••{card.lastFour}, expires {card.expires}
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  attempt(async () => {
                    await removePaymentMethod(card.id);
                    await reloadCards();
                  }, 'Card removed', 'Card not removed')
                }
              >
                Remove
              </Button>
            </div>
          ))}
        </Card>
      )}
      <FilterBar {...bar} placeholder="Payment number, policy..." />
      <Card title="Payment history">
        <Table
          rows={rows}
          empty="No payments found."
          columns={[
            ['Payment', (p) => <><p className="font-medium">{p.paymentNumber}</p><p className="text-neutral-500">{p.description}</p></>],
            ['Policy', (p) => p.policyNumber],
            ['Amount', (p) => money(p.amount)],
            ['Due date', (p) => day(p.dueDate)],
            ['Status', (p) => <StatusBadge status={p.status} />],
            ['Actions', (p) => (
              <div className="flex gap-2">
                <Button variant="outline" size="sm" aria-label="View" onClick={() => setSelected(p)}><Eye className="h-4 w-4" /></Button>
                <Button variant="outline" size="sm" aria-label="Download PDF" onClick={() => downloadReceipt(p)}><Download className="h-4 w-4" /></Button>
              </div>
            )],
          ]}
        />
      </Card>
      {selected && (
        <PaymentModal
          payment={selected}
          onClose={() => setSelected(null)}
          onPay={() => {
            setDraft({ policyId: selected.policyId, amount: selected.amount });
            setSelected(null);
          }}
        />
      )}
      {draft && (
        <MakePaymentModal
          draft={draft}
          policies={policies}
          cards={cards}
          onAddCard={() => setAddingCard(true)}
          onClose={() => setDraft(null)}
          onPaid={() => Promise.all([reload(), reloadPolicies()])}
        />
      )}
      {addingCard && <AddCardModal onClose={() => setAddingCard(false)} onAdd={reloadCards} />}
    </div>
  );
};

export default Payments;
