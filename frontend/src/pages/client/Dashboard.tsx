import React from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, CreditCard, FileText, Shield, TrendingUp } from 'lucide-react';
import PageHeader from '@/components/common/PageHeader';
import Card from '@/components/common/Card';
import StatusBadge from '@/components/common/StatusBadge';
import StatGrid from '@/components/kit/StatGrid';
import Table from '@/components/kit/Table';
import PageLoader from '@/components/kit/PageLoader';
import ProtectionHub from '@/components/client/ProtectionHub';
import IdCards from '@/components/client/IdCards';
import { useAppSelector } from '@/hooks/useAppDispatch';
import { useList } from '@/hooks/useList';
import { ROUTES } from '@/lib/constants';
import { day, money } from '@/lib/format';
import { fetchClientDashboard } from '@/services/portalService';

const loadDashboard = async () => [await fetchClientDashboard()];

const QUICK_ACTIONS = [
  { to: ROUTES.CLIENT.CLAIMS, icon: FileText, title: 'File a Claim', note: 'Submit a new insurance claim' },
  { to: ROUTES.CLIENT.PAYMENTS, icon: CreditCard, title: 'Make a Payment', note: 'Pay your premium online' },
  { to: ROUTES.CLIENT.DOCUMENTS, icon: Shield, title: 'View Documents', note: 'Access policy documents' },
];

const more = (to: string, text: string) => (
  <Link to={to} className="text-sm font-medium text-primary">{text} →</Link>
);

const Dashboard: React.FC = () => {
  const user = useAppSelector((state) => state.auth.user);
  const { items, loading } = useList(loadDashboard, 'your dashboard');
  const data = items[0];

  if (loading || !data) return <PageLoader />;
  const { policies, claims, payments, stats } = data;

  return (
    <div className="space-y-6">
      <PageHeader title={`Welcome back, ${user?.firstName}!`} description="Here's an overview of your insurance portfolio" />
      <ProtectionHub policies={policies} />
      {stats.pendingPayments > 0 && (
        <div className="flex flex-wrap items-center gap-3 rounded-lg bg-amber-50 p-4 text-amber-800">
          <AlertTriangle className="h-5 w-5" />
          {stats.pendingPayments} payment{stats.pendingPayments > 1 ? 's are' : ' is'} waiting. Pay to keep your coverage active.
          {more(ROUTES.CLIENT.PAYMENTS, 'View payments')}
        </div>
      )}
      <StatGrid
        stats={[
          { label: 'Total policies', value: stats.totalPolicies, icon: Shield, color: 'text-indigo-500' },
          { label: 'Active claims', value: stats.activeClaims, icon: FileText, color: 'text-yellow-500' },
          { label: 'Pending payments', value: stats.pendingPayments, icon: CreditCard, color: 'text-red-500' },
          { label: 'Total coverage', value: `$${(stats.totalCoverage / 1_000_000).toFixed(1)}M`, icon: TrendingUp, color: 'text-green-500' },
        ]}
      />
      <IdCards policies={policies as React.ComponentProps<typeof IdCards>['policies']} holder={`${user?.firstName ?? ''} ${user?.lastName ?? ''}`} />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card title="Active policies">
          {policies.filter((p) => p.status === 'ACTIVE').slice(0, 3).map((p) => (
            <div key={p.id} className="border-b border-neutral-100 py-3 text-sm">
              <div className="flex justify-between">
                <h4 className="font-medium">{p.type} <span className="text-neutral-500">{p.policyNumber}</span></h4>
                <StatusBadge status={p.status} />
              </div>
              <p className="text-neutral-600">
                Coverage {money(p.coverage)} • {money(p.premium)}/year • Expires {day(p.expiryDate)}
              </p>
            </div>
          ))}
          <p className="pt-3">{more(ROUTES.CLIENT.POLICIES, 'View all policies')}</p>
        </Card>
        <Card title="Recent claims">
          {claims.map((c) => (
            <div key={c.id} className="border-b border-neutral-100 py-3 text-sm">
              <div className="flex justify-between gap-2">
                <h4 className="font-medium">{c.type} <span className="text-neutral-500">{c.claimNumber}</span></h4>
                <StatusBadge status={c.status} />
              </div>
              <p className="break-words text-neutral-600">{c.description}</p>
              <p className="text-neutral-500">{money(c.amount)} • {day(c.submittedDate)}</p>
            </div>
          ))}
          {claims.length === 0 && <p className="py-3 text-neutral-500">No claims filed yet.</p>}
          <p className="pt-3">{more(ROUTES.CLIENT.CLAIMS, 'File or track a claim')}</p>
        </Card>
      </div>
      <Card title="Recent payments">
        <Table
          rows={payments}
          empty="No payments yet."
          columns={[
            ['Policy', (p) => p.policyNumber],
            ['Amount', (p) => money(p.amount)],
            ['Due date', (p) => day(p.dueDate)],
            ['Method', (p) => p.method],
            ['Status', (p) => <StatusBadge status={p.status} />],
          ]}
        />
        <p className="pt-3">{more(ROUTES.CLIENT.PAYMENTS, 'View all payments')}</p>
      </Card>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {QUICK_ACTIONS.map(({ to, icon: Icon, title, note }) => (
          <Link key={title} to={to} className="rounded-lg border border-neutral-200 p-4 hover:border-primary">
            <Icon className="mb-2 h-6 w-6 text-primary" />
            <h4 className="font-medium">{title}</h4>
            <p className="text-sm text-neutral-600">{note}</p>
          </Link>
        ))}
      </div>
    </div>
  );
};

export default Dashboard;
