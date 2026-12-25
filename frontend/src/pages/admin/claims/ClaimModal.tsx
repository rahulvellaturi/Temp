import React from 'react';
import { Download } from 'lucide-react';
import Button from '@/components/common/Button';
import Dialog from '@/components/kit/Dialog';
import Details from '@/components/kit/Details';
import { day, label, money } from '@/lib/format';
import { downloadPdf } from '@/lib/pdf';
import type { Claim } from '@/types';
import ClaimActions from './ClaimActions';
import './ClaimModal.css';

export const claimant = (c: Claim) => `${c.user?.firstName ?? ''} ${c.user?.lastName ?? ''}`.trim();

const pairs = (c: Claim): [string, string][] => [
  ['Claim number', c.claimNumber],
  ['Status', label(c.status)],
  ['Amount', money(c.payoutAmount)],
  ['Policy number', c.policy?.policyNumber ?? 'N/A'],
  ['Customer', claimant(c)],
  ['Email', c.user?.email ?? 'N/A'],
  ['Adjuster', c.assignedAdjuster ? `${c.assignedAdjuster.firstName} ${c.assignedAdjuster.lastName}` : 'Not assigned'],
  ['Incident date', day(c.incidentDate?.slice(0, 10) + 'T00:00:00')],
  ['Location', c.incidentLocation],
  ['Description', c.description],
];

interface Props {
  claim: Claim;
  canDecide: boolean;
  onClose: () => void;
  onChanged: () => unknown;
}

const ClaimModal: React.FC<Props> = ({ claim, canDecide, onClose, onChanged }) => (
  <Dialog title={`Claim ${claim.claimNumber}`} subtitle={label(claim.status)} onClose={onClose}>
    <Details pairs={pairs(claim)} />
    <div className="claim-modal-div">
      <Button size="sm" variant="outline" onClick={() => downloadPdf(claim.claimNumber, 'Claim summary', pairs(claim))}>
        <Download className="claim-modal-download" /> Download PDF
      </Button>
      {canDecide && <ClaimActions claim={claim} onChanged={onChanged} />}
    </div>
  </Dialog>
);

export default ClaimModal;
