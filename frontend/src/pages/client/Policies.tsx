import React, { useState } from 'react';
import { Download, Eye, Plus, Shield } from 'lucide-react';
import PageHeader from '@/components/common/PageHeader';
import Card from '@/components/common/Card';
import Button from '@/components/common/Button';
import StatusBadge from '@/components/common/StatusBadge';
import FilterBar from '@/components/kit/FilterBar';
import EmptyState from '@/components/kit/EmptyState';
import PageLoader from '@/components/kit/PageLoader';
import { useList } from '@/hooks/useList';
import { useFilter } from '@/hooks/useFilter';
import { day, label, money, options } from '@/lib/format';
import { getPolicyIcon } from '@/components/common/policyIcon';
import { attempt } from '@/lib/attempt';
import { api } from '@/lib/api';
import { fetchClientPolicies } from '@/services/portalService';
import PolicyModal, { ClientPolicy, downloadPolicy } from './PolicyModal';

const requestQuote = () =>
  attempt(
    () => api.post('/policies/quote-requests', { product: 'New cover', details: 'Asked from the Policies page. Please get in touch.' }),
    'Quote requested',
    'Request not sent'
  );

const Policies: React.FC = () => {
  const { items, loading } = useList<ClientPolicy>(fetchClientPolicies, 'your policies');
  const [selected, setSelected] = useState<ClientPolicy | null>(null);
  const { rows, bar } = useFilter(items, (p) => `${p.policyNumber} ${p.type} ${p.description}`, [
    { label: 'Status', options: options(['ACTIVE', 'PENDING', 'INACTIVE', 'EXPIRED', 'CANCELLED']), value: (p) => p.status },
    { label: 'Policy type', options: options(['AUTO', 'HOME', 'LIFE', 'HEALTH', 'BUSINESS']), value: (p) => p.type },
  ]);
  const quoteButton = (
    <Button onClick={requestQuote}>
      <Plus className="mr-2 h-4 w-4" /> Request Quote
    </Button>
  );

  if (loading) return <PageLoader />;

  return (
    <div className="space-y-6">
      <PageHeader title="My Policies" description="Manage your insurance policies and coverage" actions={quoteButton} />
      <FilterBar {...bar} placeholder="Policy number, type..." />
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
        {rows.map((policy) => (
          <Card key={policy.id}>
            <div className="mb-4 flex items-start justify-between gap-2">
              <div className="flex gap-3">
                {getPolicyIcon(policy.type, 'h-6 w-6 text-primary')}
                <div>
                  <h3 className="font-semibold">{label(policy.type)} Insurance</h3>
                  <p className="text-sm text-neutral-600">{policy.policyNumber}</p>
                </div>
              </div>
              <StatusBadge status={policy.status} />
            </div>
            <dl className="mb-4 space-y-1 text-sm">
              {[
                ['Coverage', money(policy.coverage)],
                ['Premium', `${money(policy.premium)}/year`],
                ['Next payment', policy.nextPayment && day(policy.nextPayment)],
                ['Expires', day(policy.endDate)],
              ].map(([name, value]) => value && (
                <div key={name} className="flex justify-between">
                  <dt className="text-neutral-600">{name}</dt>
                  <dd className="font-medium">{value}</dd>
                </div>
              ))}
            </dl>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" className="flex-1" onClick={() => setSelected(policy)}>
                <Eye className="mr-2 h-4 w-4" /> View Details
              </Button>
              <Button variant="outline" size="sm" aria-label="Download PDF" onClick={() => downloadPolicy(policy)}>
                <Download className="h-4 w-4" />
              </Button>
            </div>
          </Card>
        ))}
      </div>
      {rows.length === 0 && (
        <Card>
          <EmptyState icon={Shield} title="No policies found">{items.length ? 'Try adjusting your filters.' : quoteButton}</EmptyState>
        </Card>
      )}
      {selected && <PolicyModal policy={selected} onClose={() => setSelected(null)} />}
    </div>
  );
};

export default Policies;
