import React from 'react';
import { Download } from 'lucide-react';
import Button from '@/components/common/Button';
import Dialog from '@/components/kit/Dialog';
import Details from '@/components/kit/Details';
import { day, label, money } from '@/lib/format';
import { downloadPdf } from '@/lib/pdf';
import { fetchClientPayments } from '@/services/portalService';
import './PaymentModal.css';

export type ClientPayment = Awaited<ReturnType<typeof fetchClientPayments>>[number];

const pairs = (p: ClientPayment): [string, string][] => [
  ['Policy', p.policyNumber],
  ['Amount', money(p.amount)],
  ['Status', label(p.status)],
  ['Due date', day(p.dueDate)],
  ['Paid date', p.paidDate ? day(p.paidDate) : 'Not paid'],
  ['Payment method', p.paymentMethod],
  ['Transaction ID', p.transactionId || 'N/A'],
  ['Description', p.description],
];

const isPaid = (p: ClientPayment) => p.status === 'COMPLETED';

export const downloadReceipt = (p: ClientPayment) =>
  downloadPdf(`${p.paymentNumber}-${isPaid(p) ? 'receipt' : 'statement'}`, isPaid(p) ? 'Payment receipt' : 'Billing statement', [
    ['Number', p.paymentNumber],
    ...pairs(p),
  ]);

const PaymentModal: React.FC<{ payment: ClientPayment; onClose: () => void; onPay: () => void }> = ({ payment, onClose, onPay }) => (
  <Dialog title={`Payment ${payment.paymentNumber}`} subtitle={payment.policyNumber} onClose={onClose}>
    <Details pairs={pairs(payment)} />
    <div className="payment-modal-div">
      <Button variant="outline" onClick={() => downloadReceipt(payment)}>
        <Download className="payment-modal-download" /> Download PDF
      </Button>
      {['PENDING', 'OVERDUE', 'FAILED'].includes(payment.status) && <Button onClick={onPay}>Pay Now</Button>}
    </div>
  </Dialog>
);

export default PaymentModal;
