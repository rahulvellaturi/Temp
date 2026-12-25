import React, { useState } from 'react';
import { Check, Search, X } from 'lucide-react';
import Button from '@/components/common/Button';
import { attempt } from '@/lib/attempt';
import { ENV } from '@/lib/constants';
import { setClaimStatus } from '@/services/portalService';
import type { Claim, ClaimStatus } from '@/types';
import './ClaimActions.css';

type Move = [status: ClaimStatus, text: string, variant: 'primary' | 'outline' | 'destructive'];

const APPROVE: Move = ['APPROVED', 'Approve', 'primary'];
const REJECT: Move = ['REJECTED', 'Reject', 'destructive'];
const MOVES: Partial<Record<ClaimStatus, Move[]>> = {
  SUBMITTED: [APPROVE, ['UNDER_REVIEW', 'Move to Review', 'outline'], REJECT],
  UNDER_REVIEW: [APPROVE, REJECT],
  ADJUSTER_ASSIGNED: [APPROVE, REJECT],
};

const ICONS: Partial<Record<ClaimStatus, typeof Check>> = { APPROVED: Check, UNDER_REVIEW: Search, REJECTED: X };

interface Props {
  claim: Claim;
  onChanged: () => unknown;
  /** Icon-only buttons, for table rows. */
  compact?: boolean;
}

const ClaimActions: React.FC<Props> = ({ claim, onChanged, compact }) => {
  const [busy, setBusy] = useState(false);

  const move = async ([status, text]: Move) => {
    if (status !== 'UNDER_REVIEW' && !window.confirm(`${text} claim ${claim.claimNumber}?`)) return;
    setBusy(true);
    await attempt(
      async () => {
        await setClaimStatus(claim.id, status);
        await onChanged();
      },
      `Claim ${claim.claimNumber} updated${ENV.DEMO_MODE ? ' (demo: resets on refresh)' : ''}`,
      'Claim not updated'
    );
    setBusy(false);
  };

  return (
    <>
      {MOVES[claim.status]?.map(([status, text, variant]) => {
        const Icon = ICONS[status]!;
        return (
          <Button key={status} size="sm" variant={variant} disabled={busy} aria-label={text} title={text} onClick={() => move([status, text, variant])}>
            {compact ? <Icon className="claim-actions-icon" /> : text}
          </Button>
        );
      })}
    </>
  );
};

export default ClaimActions;
