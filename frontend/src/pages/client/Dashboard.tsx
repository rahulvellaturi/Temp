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
import './Dashboard.css';

const loadDashboard = async () => [await fetchClientDashboard()];

const QUICK_ACTIONS = [
  { to: ROUTES.CLIENT.CLAIMS, icon: FileText, title: 'File a Claim', note: 'Submit a new insurance claim' },
  { to: ROUTES.CLIENT.PAYMENTS, icon: CreditCard, title: 'Make a Payment', note: 'Pay your premium online' },
  { to: ROUTES.CLIENT.DOCUMENTS, icon: Shield, title: 'View Documents', note: 'Access policy documents' },
];

const more = (to: string, text: string) => (
  <Link to={to} className="client-dashboard-link">{text} →</Link>
);

const Dashboard: React.FC = () => {
  const user = useAppSelector((state) => state.auth.user);
  const { items, loading } = useList(loadDashboard, 'your dashboard');
  const data = items[0];

  if (loading || !data) return <PageLoader />;
  const { policies, claims, payments, stats } = data;

  return (
    <div className="client-dashboard-div">
      <PageHeader title={`Welcome back, ${user?.firstName}!`} description="Here's an overview of your insurance portfolio" />
      <ProtectionHub policies={policies} />
      {stats.pendingPayments > 0 && (
        <div className="client-dashboard-div-2">
          <AlertTriangle className="client-dashboard-alert-triangle" />
          {stats.pendingPayments} payment{stats.pendingPayments > 1 ? 's are' : ' is'} waiting. Pay to keep your coverage active.
          {more(ROUTES.CLIENT.PAYMENTS, 'View payments')}
        </div>
      )}
      <StatGrid
        stats={[
          { label: 'Total policies', value: stats.totalPolicies, icon: Shield, color: 'client-dashboard-stat-grid' },
          { label: 'Active claims', value: stats.activeClaims, icon: FileText, color: 'client-dashboard-stat-grid-2' },
          { label: 'Pending payments', value: stats.pendingPayments, icon: CreditCard, color: 'client-dashboard-stat-grid-3' },
          { label: 'Total coverage', value: `$${(stats.totalCoverage / 1_000_000).toFixed(1)}M`, icon: TrendingUp, color: 'client-dashboard-stat-grid-4' },
        ]}
      />
      <IdCards policies={policies as React.ComponentProps<typeof IdCards>['policies']} holder={`${user?.firstName ?? ''} ${user?.lastName ?? ''}`} />
      <div className="client-dashboard-div-3">
        <Card title="Active policies">
          {policies.filter((p) => p.status === 'ACTIVE').slice(0, 3).map((p) => (
            <div key={p.id} className="client-dashboard-div-4">
              <div className="client-dashboard-div-5">
                <h4 className="client-dashboard-h4">{p.type} <span className="client-dashboard-span">{p.policyNumber}</span></h4>
                <StatusBadge status={p.status} />
              </div>
              <p className="client-dashboard-p">
                Coverage {money(p.coverage)} • {money(p.premium)}/year • Expires {day(p.expiryDate)}
              </p>
            </div>
          ))}
          <p className="client-dashboard-p-2">{more(ROUTES.CLIENT.POLICIES, 'View all policies')}</p>
        </Card>
        <Card title="Recent claims">
          {claims.map((c) => (
            <div key={c.id} className="client-dashboard-div-4">
              <div className="client-dashboard-div-6">
                <h4 className="client-dashboard-h4">{c.type} <span className="client-dashboard-span">{c.claimNumber}</span></h4>
                <StatusBadge status={c.status} />
              </div>
              <p className="client-dashboard-p-3">{c.description}</p>
              <p className="client-dashboard-span">{money(c.amount)} • {day(c.submittedDate)}</p>
            </div>
          ))}
          {claims.length === 0 && <p className="client-dashboard-p-4">No claims filed yet.</p>}
          <p className="client-dashboard-p-2">{more(ROUTES.CLIENT.CLAIMS, 'File or track a claim')}</p>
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
        <p className="client-dashboard-p-2">{more(ROUTES.CLIENT.PAYMENTS, 'View all payments')}</p>
      </Card>
      <div className="client-dashboard-div-7">
        {QUICK_ACTIONS.map(({ to, icon: Icon, title, note }) => (
          <Link key={title} to={to} className="client-dashboard-link-2 panel">
            <Icon className="client-dashboard-icon" />
            <h4 className="client-dashboard-h4">{title}</h4>
            <p className="client-dashboard-p-5">{note}</p>
          </Link>
        ))}
      </div>
    </div>
  );
};

export default Dashboard;
