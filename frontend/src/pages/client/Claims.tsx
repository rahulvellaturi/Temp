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
import './Claims.css';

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
      <Plus className="client-claims-plus" /> File New Claim
    </Button>
  );

  if (loading) return <PageLoader />;

  return (
    <div className="client-claims-div">
      <PageHeader title="Claims Center" description="File new claims and track existing ones" actions={fileButton} />
      <StatGrid
        stats={[
          { label: 'Total claims', value: items.length, icon: FileText, color: 'client-claims-stat-grid' },
          { label: 'Under review', value: count('SUBMITTED', 'UNDER_REVIEW'), icon: Clock, color: 'client-claims-stat-grid-2' },
          { label: 'Approved', value: count('APPROVED', 'PAID'), icon: CheckCircle, color: 'client-claims-stat-grid-3' },
          { label: 'Total paid', value: money(items.filter((c) => c.status === 'PAID').reduce((sum, c) => sum + c.amount, 0)), icon: DollarSign, color: 'client-claims-stat-grid-3' },
        ]}
      />
      <FilterBar {...bar} placeholder="Claim number, type..." />
      {rows.map((claim) => (
        <Card key={claim.id}>
          <div className="client-claims-div-2">
            <div className="client-claims-div-3">
              {getPolicyIcon(claim.policyType, 'client-claims-claims')}
              <div className="client-claims-div-4">
                <div className="client-claims-div-5">
                  <h3 className="client-claims-h3">{claim.claimNumber}</h3>
                  <StatusBadge status={claim.status} />
                </div>
                <p className="client-claims-p">{claim.type} • {claim.policyNumber}</p>
                <p className="client-claims-p-2">{claim.description}</p>
                <div className="client-claims-div-6">
                  <span><Calendar className="client-claims-calendar" />Filed {day(claim.submittedDate)}</span>
                  <span><DollarSign className="client-claims-calendar" />{money(claim.amount)}</span>
                  {claim.location && <span><MapPin className="client-claims-calendar" />{claim.location}</span>}
                </div>
              </div>
            </div>
            <Button variant="outline" size="sm" onClick={() => setSelected(claim)}>
              <Eye className="client-claims-plus" /> View Details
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
