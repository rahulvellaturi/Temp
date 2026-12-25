import React, { useState } from 'react';
import { CheckCircle, Clock, Download, Eye, FileText, XCircle } from 'lucide-react';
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
import { useAppSelector } from '@/hooks/useAppDispatch';
import { canDecideClaims } from '@/lib/permissions';
import { day, label, money, options } from '@/lib/format';
import { ENV } from '@/lib/constants';
import { downloadPdf } from '@/lib/pdf';
import { fetchAdminClaims } from '@/services/portalService';
import type { Claim } from '@/types';
import ClaimActions from './claims/ClaimActions';
import ClaimModal, { claimant } from './claims/ClaimModal';
import './Claims.css';

const STATUSES = ['SUBMITTED', 'UNDER_REVIEW', 'ADJUSTER_ASSIGNED', 'APPROVED', 'REJECTED', 'PAID', 'CLOSED'];

const exportClaims = (claims: Claim[]) =>
  downloadPdf(
    'assureme-claims',
    'Claim list',
    claims.map((c) => [c.claimNumber, label(c.status), claimant(c), label(c.policy?.policyType), money(c.payoutAmount)]),
    ['Claim number', 'Status', 'Customer', 'Type', 'Amount']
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
    <div className="admin-claims-div">
      <PageHeader
        title="Claims Management"
        description={ENV.DEMO_MODE ? 'Demo mode: your decisions reset when you refresh the page' : 'Review and decide on claims'}
        actions={<Button variant="outline" onClick={() => exportClaims(rows)}><Download className="admin-claims-download" /> Export PDF</Button>}
      />
      <StatGrid
        stats={[
          { label: 'Total claims', value: items.length, icon: FileText, color: 'admin-claims-stat-grid' },
          { label: 'Pending', value: count('SUBMITTED', 'UNDER_REVIEW', 'ADJUSTER_ASSIGNED'), icon: Clock, color: 'admin-claims-stat-grid-2' },
          { label: 'Approved', value: count('APPROVED', 'PAID'), icon: CheckCircle, color: 'admin-claims-stat-grid-3' },
          { label: 'Rejected', value: count('REJECTED'), icon: XCircle, color: 'admin-claims-stat-grid-4' },
        ]}
      />
      <FilterBar {...bar} placeholder="Number, customer, description..." />
      <Card title={`Claims (${rows.length})`}>
        <Table
          rows={rows}
          empty="No claims match these filters."
          columns={[
            ['Claim', (c) => <span className="admin-claims-span">{c.claimNumber}</span>, { minWidth: 220 }],
            ['Customer', (c) => claimant(c)],
            ['Type', (c) => label(c.policy?.policyType), { minWidth: 120 }],
            ['Status', (c) => <StatusBadge status={c.status} />, { minWidth: 200 }],
            ['Description', (c) => <p className="admin-claims-p" title={c.description}>{c.description}</p>, { minWidth: 240, flex: 2 }],
            ['Amount', (c) => money(c.payoutAmount), { minWidth: 120 }],
            ['Submitted', (c) => day(c.submittedAt), { minWidth: 130 }],
            ['Documents', (c) => c.documents?.length ?? 0, { minWidth: 130 }],
            ['Actions', (c) => (
              <div className="admin-claims-div-2">
                <Button variant="outline" size="sm" aria-label="View" title="View" onClick={() => setSelectedId(c.id)}><Eye className="admin-claims-eye" /></Button>
                {canDecide && <ClaimActions claim={c} onChanged={reload} compact />}
              </div>
            ), { minWidth: 210 }],
          ]}
        />
      </Card>
      {selected && <ClaimModal claim={selected} canDecide={canDecide} onClose={() => setSelectedId(null)} onChanged={reload} />}
    </div>
  );
};

export default AdminClaims;
