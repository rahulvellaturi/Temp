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
import { fetchClientPayments, fetchPolicyOptions } from '@/services/portalService';
import PaymentModal, { ClientPayment, downloadReceipt } from './payments/PaymentModal';
import MakePaymentModal, { PayDraft } from './payments/MakePaymentModal';
import AddCardModal, { SavedCard } from './payments/AddCardModal';
import './Payments.css';

const Payments: React.FC = () => {
  const { items, loading, reload } = useList<ClientPayment>(fetchClientPayments, 'your payments');
  const { items: policies, reload: reloadPolicies } = useList(fetchPolicyOptions, 'your balances');
  const [cards, setCards] = useState<SavedCard[]>([]);
  const [selected, setSelected] = useState<ClientPayment | null>(null);
  const [draft, setDraft] = useState<PayDraft | null>(null);
  const [addingCard, setAddingCard] = useState(false);
  const { rows, bar } = useFilter(items, (p) => `${p.paymentNumber} ${p.policyNumber} ${p.description}`, [
    { label: 'Status', options: options(['PENDING', 'OVERDUE', 'PROCESSING', 'COMPLETED', 'FAILED', 'REFUNDED']), value: (p) => p.status },
  ]);
  const month = new Date().toISOString().slice(0, 7);
  const paidThisMonth = items.filter((p) => p.paidDate?.startsWith(month)).reduce((sum, p) => sum + p.amount, 0);
  const due = policies.filter((p) => p.balance > 0);

  if (loading) return <PageLoader />;

  return (
    <div className="payments-div">
      <PageHeader
        title="Billing & Payments"
        description="Manage your payments and billing information"
        actions={
          <div className="payments-div-2">
            <Button variant="outline" onClick={() => setAddingCard(true)}>
              <CreditCard className="payments-credit-card" /> Add Payment Method
            </Button>
            <Button onClick={() => setDraft({})}>
              <Plus className="payments-credit-card" /> Make Payment
            </Button>
          </div>
        }
      />
      <StatGrid
        stats={[
          { label: 'Records', value: items.length, icon: Receipt, color: 'payments-stat-grid' },
          { label: 'Awaiting payment', value: items.filter((p) => p.status === 'PENDING' || p.status === 'OVERDUE').length, icon: Clock, color: 'payments-stat-grid-2' },
          { label: 'Paid this month', value: money(paidThisMonth), icon: Banknote, color: 'payments-stat-grid-3' },
          { label: 'Outstanding', value: money(due.reduce((sum, p) => sum + p.balance, 0)), icon: RefreshCw, color: 'payments-stat-grid-4' },
        ]}
      />
      {due.length > 0 && (
        <Card title="Outstanding balances">
          {due.map((policy) => (
            <div key={policy.id} className="payments-div-3">
              <span>{policy.description} <span className="payments-span">{policy.number}</span></span>
              <span className="payments-span-2">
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
            <p key={card.id} className="payments-p">
              <CreditCard className="payments-credit-card-2" />
              {card.nickname} ••••{card.lastFour}, expires {card.expires}
            </p>
          ))}
        </Card>
      )}
      <FilterBar {...bar} placeholder="Payment number, policy..." />
      <Card title="Payment history">
        <Table
          rows={rows}
          empty="No payments found."
          columns={[
            ['Payment', (p) => <><p className="payments-p-2">{p.paymentNumber}</p><p className="payments-p-3">{p.description}</p></>],
            ['Policy', (p) => p.policyNumber],
            ['Amount', (p) => money(p.amount)],
            ['Due date', (p) => day(p.dueDate)],
            ['Status', (p) => <StatusBadge status={p.status} />],
            ['Actions', (p) => (
              <div className="payments-div-4">
                <Button variant="outline" size="sm" aria-label="View" onClick={() => setSelected(p)}><Eye className="payments-eye" /></Button>
                <Button variant="outline" size="sm" aria-label="Download PDF" onClick={() => downloadReceipt(p)}><Download className="payments-eye" /></Button>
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
      {addingCard && <AddCardModal onClose={() => setAddingCard(false)} onAdd={(card) => setCards((all) => [...all, card])} />}
    </div>
  );
};

export default Payments;
