import React from 'react';
import { Download } from 'lucide-react';
import Button from '@/components/common/Button';
import Dialog from '@/components/kit/Dialog';
import Details from '@/components/kit/Details';
import { attempt } from '@/lib/attempt';
import { day, label, money } from '@/lib/format';
import { downloadPdf } from '@/lib/pdf';
import { fetchAdminPolicies, setPolicyStatus } from '@/services/portalService';
import './PolicyModal.css';

export type AdminPolicy = Awaited<ReturnType<typeof fetchAdminPolicies>>[number];

const pairs = (p: AdminPolicy): [string, string][] => [
  ['Policy number', p.policyNumber],
  ['Type', label(p.type)],
  ['Status', label(p.status)],
  ['Client', p.clientName],
  ['Email', p.clientEmail],
  ['Premium', money(p.premium)],
  ['Coverage', money(p.coverage)],
  ['Deductible', money(p.deductible)],
  ['Start date', day(p.startDate)],
  ['End date', day(p.endDate)],
  ['Claims', `${p.claimsCount} (${money(p.totalClaimsAmount)} paid)`],
  ['Description', p.description],
];

interface Props {
  policy: AdminPolicy;
  canEdit: boolean;
  onClose: () => void;
  onEdit: () => void;
  onChanged: () => unknown;
}

const PolicyModal: React.FC<Props> = ({ policy, canEdit, onClose, onEdit, onChanged }) => {
  const setStatus = async (status: string, done: string) => {
    const changed = await attempt(
      async () => {
        await setPolicyStatus(policy.id, status);
        await onChanged();
      },
      done,
      'Status not changed'
    );
    if (changed) onClose();
  };

  return (
    <Dialog title={policy.policyNumber} subtitle={policy.clientName} onClose={onClose}>
      <Details pairs={pairs(policy)} />
      <div className="policies-policy-modal-div">
        <Button variant="outline" onClick={() => downloadPdf(policy.policyNumber, 'Policy summary', pairs(policy))}>
          <Download className="policies-policy-modal-download" /> Download PDF
        </Button>
        {canEdit && policy.status === 'ACTIVE' && (
          <Button variant="destructive" onClick={() => window.confirm('Cancel this policy?') && setStatus('CANCELLED', 'Policy cancelled')}>
            Cancel Policy
          </Button>
        )}
        {canEdit && policy.status === 'CANCELLED' && <Button onClick={() => setStatus('ACTIVE', 'Policy activated')}>Activate</Button>}
        {canEdit && <Button onClick={onEdit}>Edit Policy</Button>}
      </div>
    </Dialog>
  );
};

export default PolicyModal;
