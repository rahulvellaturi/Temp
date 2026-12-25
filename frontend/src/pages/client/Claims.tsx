import React, { useState } from 'react';
import { Calendar, CheckCircle, Clock, DollarSign, Eye, FileText, MapPin, Plus } from 'lucide-react';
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
import { day, money, options } from '@/lib/format';
import { getPolicyIcon } from '@/components/common/policyIcon';
import { fetchClientClaims } from '@/services/portalService';
import ClaimDetailsModal, { ClientClaim } from './claims/ClaimDetailsModal';
import NewClaimModal from './claims/NewClaimModal';

const loadClaims = async (): Promise<ClientClaim[]> => fetchClientClaims();

const Claims: React.FC = () => {
  const { items, loading, reload } = useList(loadClaims, 'your claims');
  const [selected, setSelected] = useState<ClientClaim | null>(null);
  const [filing, setFiling] = useState(false);
  const { rows, bar } = useFilter(items, (c) => `${c.claimNumber} ${c.type} ${c.description}`, [
    { label: 'Status', options: options(['SUBMITTED', 'UNDER_REVIEW', 'APPROVED', 'DENIED', 'PAID', 'CLOSED']), value: (c) => c.status },
    { label: 'Policy type', options: options(['AUTO', 'HOME', 'LIFE', 'HEALTH']), value: (c) => c.policyType },
  ]);
  const count = (...statuses: string[]) => items.filter((c) => statuses.includes(c.status)).length;
  const fileButton = (
    <Button onClick={() => setFiling(true)}>
      <Plus className="mr-2 h-4 w-4" /> File New Claim
    </Button>
  );

  if (loading) return <PageLoader />;

  return (
    <div className="space-y-6">
      <PageHeader title="Claims Center" description="File new claims and track existing ones" actions={fileButton} />
      <StatGrid
        stats={[
          { label: 'Total claims', value: items.length, icon: FileText, color: 'text-indigo-500' },
          { label: 'Under review', value: count('SUBMITTED', 'UNDER_REVIEW'), icon: Clock, color: 'text-yellow-500' },
          { label: 'Approved', value: count('APPROVED', 'PAID'), icon: CheckCircle, color: 'text-green-500' },
          { label: 'Total paid', value: money(items.filter((c) => c.status === 'PAID').reduce((sum, c) => sum + c.amount, 0)), icon: DollarSign, color: 'text-green-500' },
        ]}
      />
      <FilterBar {...bar} placeholder="Claim number, type..." />
      {rows.map((claim) => (
        <Card key={claim.id}>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex min-w-0 gap-3">
              {getPolicyIcon(claim.policyType, 'h-6 w-6 shrink-0')}
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-semibold">{claim.claimNumber}</h3>
                  <StatusBadge status={claim.status} />
                </div>
                <p className="text-sm text-neutral-600">{claim.type} • {claim.policyNumber}</p>
                <p className="break-words text-sm">{claim.description}</p>
                <div className="flex flex-wrap gap-4 text-xs text-neutral-500">
                  <span><Calendar className="mr-1 inline h-3 w-3" />Filed {day(claim.submittedDate)}</span>
                  <span><DollarSign className="mr-1 inline h-3 w-3" />{money(claim.amount)}</span>
                  {claim.location && <span><MapPin className="mr-1 inline h-3 w-3" />{claim.location}</span>}
                </div>
              </div>
            </div>
            <Button variant="outline" size="sm" onClick={() => setSelected(claim)}>
              <Eye className="mr-2 h-4 w-4" /> View Details
            </Button>
          </div>
        </Card>
      ))}
      {rows.length === 0 && (
        <Card>
          <EmptyState icon={FileText} title="No claims found">{items.length ? 'Try adjusting your filters.' : fileButton}</EmptyState>
        </Card>
      )}
      {selected && <ClaimDetailsModal claim={selected} onClose={() => setSelected(null)} />}
      {filing && <NewClaimModal onClose={() => setFiling(false)} onFiled={reload} />}
    </div>
  );
};

export default Claims;
