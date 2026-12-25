import React, { useState } from 'react';
import Button from '@/components/common/Button';
import { attempt } from '@/lib/attempt';
import { setClaimStatus } from '@/services/portalService';
import type { Claim, ClaimStatus } from '@/types';

type Move = [status: ClaimStatus, text: string, variant: 'primary' | 'outline' | 'destructive'];

const APPROVE: Move = ['APPROVED', 'Approve', 'primary'];
const REJECT: Move = ['REJECTED', 'Reject', 'destructive'];
const MOVES: Partial<Record<ClaimStatus, Move[]>> = {
  SUBMITTED: [APPROVE, ['UNDER_REVIEW', 'Move to Review', 'outline'], REJECT],
  UNDER_REVIEW: [APPROVE, REJECT],
  ADJUSTER_ASSIGNED: [APPROVE, REJECT],
};

const ClaimActions: React.FC<{ claim: Claim; onChanged: () => unknown }> = ({ claim, onChanged }) => {
  const [busy, setBusy] = useState(false);

  const move = async ([status, text]: Move) => {
    if (status !== 'UNDER_REVIEW' && !window.confirm(`${text} claim ${claim.claimNumber}?`)) return;
    setBusy(true);
    await attempt(
      async () => {
        await setClaimStatus(claim.id, status);
        await onChanged();
      },
      `Claim ${claim.claimNumber} updated`,
      'Claim not updated'
    );
    setBusy(false);
  };

  return (
    <>
      {MOVES[claim.status]?.map((m) => (
        <Button key={m[0]} size="sm" variant={m[2]} disabled={busy} onClick={() => move(m)}>
          {m[1]}
        </Button>
      ))}
    </>
  );
};

export default ClaimActions;
