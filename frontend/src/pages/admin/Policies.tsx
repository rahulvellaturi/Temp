import React, { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { CheckCircle, Clock, Download, Edit, Eye, Plus, RefreshCw, Shield, XCircle } from 'lucide-react';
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
import { canSell, canUnderwrite } from '@/lib/permissions';
import { day, label, money, options } from '@/lib/format';
import { downloadPdf } from '@/lib/pdf';
import { fetchAdminPolicies } from '@/services/portalService';
import PolicyModal, { AdminPolicy } from './policies/PolicyModal';
import PolicyFormModal from './policies/PolicyFormModal';
import './Policies.css';

const exportPolicies = (policies: AdminPolicy[]) =>
  downloadPdf(
    'assureme-policies',
    'Policy list',
    policies.map((p) => [p.policyNumber, p.type, p.status, p.clientName, money(p.premium), money(p.coverage)]),
    ['Policy number', 'Type', 'Status', 'Client', 'Premium', 'Coverage']
  );

const AdminPolicies: React.FC = () => {
  const role = useAppSelector((state) => state.auth.user?.role);
  const wantsCreate = Boolean((useLocation().state as { create?: boolean } | null)?.create);
  const { items, loading, reload } = useList<AdminPolicy>(fetchAdminPolicies, 'policies');
  const [viewing, setViewing] = useState<AdminPolicy | null>(null);
  // null = closed, {} = new policy, a policy = edit it
  const [editing, setEditing] = useState<Partial<AdminPolicy> | null>(wantsCreate && canSell(role) ? {} : null);
  const { rows, bar } = useFilter(items, (p) => `${p.policyNumber} ${p.clientName} ${p.description}`, [
    { label: 'Type', options: options(['AUTO', 'HOME', 'LIFE', 'HEALTH', 'BUSINESS']), value: (p) => p.type },
    { label: 'Status', options: options(['ACTIVE', 'PENDING', 'INACTIVE', 'EXPIRED', 'CANCELLED']), value: (p) => p.status },
  ]);
  const count = (status: string) => items.filter((p) => p.status === status).length;

  if (loading) return <PageLoader />;

  return (
    <div className="admin-policies-div">
      <PageHeader
        title="Policy Management"
        description="Manage insurance policies across the business"
        actions={
          <div className="admin-policies-div-2">
            <Button variant="outline" onClick={reload}><RefreshCw className="admin-policies-refresh-cw" /> Refresh</Button>
            <Button variant="outline" onClick={() => exportPolicies(rows)}><Download className="admin-policies-refresh-cw" /> Export PDF</Button>
            {canSell(role) && <Button onClick={() => setEditing({})}><Plus className="admin-policies-refresh-cw" /> Create Policy</Button>}
          </div>
        }
      />
      <StatGrid
        stats={[
          { label: 'Total policies', value: items.length, icon: Shield, color: 'admin-policies-stat-grid', note: `${money(items.reduce((s, p) => s + p.premium, 0))} in premiums` },
          { label: 'Active', value: count('ACTIVE'), icon: CheckCircle, color: 'admin-policies-stat-grid-2' },
          { label: 'Pending', value: count('PENDING'), icon: Clock, color: 'admin-policies-stat-grid-3' },
          { label: 'Expired', value: count('EXPIRED'), icon: XCircle, color: 'admin-policies-stat-grid-4' },
        ]}
      />
      <FilterBar {...bar} placeholder="Number, client, description..." />
      <Card title={`Policies (${rows.length})`}>
        <Table
          rows={rows}
          empty="No policies match these filters."
          columns={[
            ['Policy', (p) => <><p className="admin-policies-p">{p.policyNumber}</p><p className="admin-policies-p-2">{p.description}</p></>],
            ['Client', (p) => <><p>{p.clientName}</p><p className="admin-policies-p-2">{p.clientEmail}</p></>],
            ['Type', (p) => label(p.type)],
            ['Status', (p) => <StatusBadge status={p.status} />],
            ['Premium', (p) => money(p.premium)],
            ['Coverage', (p) => money(p.coverage)],
            ['Renewal', (p) => day(p.renewalDate)],
            ['Actions', (p) => (
              <div className="admin-policies-div-3">
                <Button variant="outline" size="sm" aria-label="View" onClick={() => setViewing(p)}><Eye className="admin-policies-eye" /></Button>
                {canUnderwrite(role) && <Button variant="outline" size="sm" aria-label="Edit" onClick={() => setEditing(p)}><Edit className="admin-policies-eye" /></Button>}
              </div>
            )],
          ]}
        />
      </Card>
      {viewing && (
        <PolicyModal
          policy={viewing}
          canEdit={canUnderwrite(role)}
          onClose={() => setViewing(null)}
          onEdit={() => {
            setEditing(viewing);
            setViewing(null);
          }}
          onChanged={reload}
        />
      )}
      {editing && <PolicyFormModal policy={editing} onClose={() => setEditing(null)} onSaved={reload} />}
    </div>
  );
};

export default AdminPolicies;
