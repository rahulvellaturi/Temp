import React, { useState } from 'react';
import { CheckCircle, Clock, Download, Eye, FileText, XCircle } from 'lucide-react';
import PageHeader from '@/components/common/PageHeader';
import Card from '@/components/common/Card';
import Button from '@/components/common/Button';
import StatusBadge from '@/components/common/StatusBadge';
import StatGrid from '@/components/kit/StatGrid';
import FilterBar from '@/components/kit/FilterBar';
import EmptyState from '@/components/kit/EmptyState';
import PageLoader from '@/components/kit/PageLoader';
import { useList } from '@/hooks/useList';
import { useFilter } from '@/hooks/useFilter';
import { useAppSelector } from '@/hooks/useAppDispatch';
import { canDecideClaims } from '@/lib/permissions';
import { day, label, money, options } from '@/lib/format';
import { downloadPdf } from '@/lib/pdf';
import { fetchAdminClaims } from '@/services/portalService';
import type { Claim } from '@/types';
import ClaimActions from './claims/ClaimActions';
import ClaimModal, { claimant } from './claims/ClaimModal';

const STATUSES = ['SUBMITTED', 'UNDER_REVIEW', 'ADJUSTER_ASSIGNED', 'APPROVED', 'REJECTED', 'PAID', 'CLOSED'];

const exportClaims = (claims: Claim[]) =>
  downloadPdf(
    'assureme-claims',
    'Claim list',
    claims.map((c) => [c.claimNumber, label(c.status), claimant(c), label(c.policy?.policyType), money(c.payoutAmount)]),
    ['Claim number', 'Status', 'Client', 'Type', 'Amount']
  );

const AdminClaims: React.FC = () => {
  const canDecide = canDecideClaims(useAppSelector((state) => state.auth.user?.role));
  const { items, loading, reload } = useList<Claim>(fetchAdminClaims, 'claims');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const { rows, bar } = useFilter(
    items,
    (c) => `${c.claimNumber} ${c.description} ${claimant(c)} ${c.user?.email}`,
    [
      { label: 'Status', options: options(STATUSES), value: (c) => c.status },
      { label: 'Type', options: options(['AUTO', 'HOME', 'HEALTH', 'LIFE']), value: (c) => c.policy?.policyType },
    ]
  );
  const count = (...statuses: string[]) => items.filter((c) => statuses.includes(c.status)).length;
  const selected = items.find((c) => c.id === selectedId);

  if (loading) return <PageLoader />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Claims Management"
        description="Review and decide on claims"
        actions={<Button variant="outline" onClick={() => exportClaims(rows)}><Download className="mr-2 h-4 w-4" /> Export PDF</Button>}
      />
      <StatGrid
        stats={[
          { label: 'Total claims', value: items.length, icon: FileText, color: 'text-indigo-500' },
          { label: 'Pending', value: count('SUBMITTED', 'UNDER_REVIEW', 'ADJUSTER_ASSIGNED'), icon: Clock, color: 'text-yellow-500' },
          { label: 'Approved', value: count('APPROVED', 'PAID'), icon: CheckCircle, color: 'text-green-500' },
          { label: 'Rejected', value: count('REJECTED'), icon: XCircle, color: 'text-red-500' },
        ]}
      />
      <FilterBar {...bar} placeholder="Number, claimant, description..." />
      {rows.map((claim) => (
        <Card key={claim.id}>
          <div className="flex flex-col gap-4 sm:flex-row sm:justify-between">
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-semibold">{claim.claimNumber}</h3>
                <span className="text-xs text-neutral-500">{label(claim.policy?.policyType)}</span>
                <StatusBadge status={claim.status} />
              </div>
              <p className="break-words text-sm">{claim.description}</p>
              <p className="text-sm text-neutral-500">
                {money(claim.payoutAmount)} • {claimant(claim)} • {day(claim.submittedAt)} • {claim.documents?.length ?? 0} documents
              </p>
            </div>
            <div className="flex flex-wrap items-start gap-2">
              <Button variant="outline" size="sm" onClick={() => setSelectedId(claim.id)}><Eye className="mr-2 h-4 w-4" /> View</Button>
              {canDecide && <ClaimActions claim={claim} onChanged={reload} />}
            </div>
          </div>
        </Card>
      ))}
      {rows.length === 0 && (
        <Card><EmptyState icon={FileText} title="No claims found">Try adjusting your filters.</EmptyState></Card>
      )}
      {selected && <ClaimModal claim={selected} canDecide={canDecide} onClose={() => setSelectedId(null)} onChanged={reload} />}
    </div>
  );
};

export default AdminClaims;
