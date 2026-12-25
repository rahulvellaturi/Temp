import Table from '@/components/kit/Table';
import React from 'react';
import { useNavigate } from 'react-router-dom';
import { BarChart3, DollarSign, Download, FileText, RefreshCw, Shield, Users } from 'lucide-react';
import PageHeader from '@/components/common/PageHeader';
import Card from '@/components/common/Card';
import Button from '@/components/common/Button';
import StatGrid from '@/components/kit/StatGrid';
import PageLoader from '@/components/kit/PageLoader';
import Insights from '@/components/admin/Insights';
import { useList } from '@/hooks/useList';
import { useAppSelector } from '@/hooks/useAppDispatch';
import { ROUTES } from '@/lib/constants';
import { day, label, money } from '@/lib/format';
import { canManage, canOpen, canSell } from '@/lib/permissions';
import { downloadPdf } from '@/lib/pdf';
import { fetchAdminDashboard } from '@/services/portalService';
import Meter from './Meter';
import './Dashboard.css';

const loadDashboard = async () => [await fetchAdminDashboard()];

const downloadReport = ({ stats, recentActivity }: any) =>
  downloadPdf('admin-dashboard-report', 'Dashboard report', [
    ...Object.entries(stats).map(([key, value]) => [label(key.replace(/([A-Z])/g, '_$1')), String(value)]),
    ...recentActivity.map((a: any) => [day(a.timestamp), `${a.user}: ${a.description}`]),
  ]);

const AdminDashboard: React.FC = () => {
  const user = useAppSelector((state) => state.auth.user);
  const navigate = useNavigate();
  const { items, loading, reload } = useList<any>(loadDashboard, 'the dashboard');
  const data = items[0];

  if (loading || !data) return <PageLoader />;
  const { stats, recentActivity } = data;
  const activeShare = (stats.activeUsers / (stats.totalUsers || 1)) * 100;

  const quickActions = [
    { title: 'Create Policy', icon: Shield, allowed: canSell(user?.role), run: () => navigate(ROUTES.ADMIN.POLICIES, { state: { create: true } }) },
    { title: 'Add User', icon: Users, allowed: canManage(user?.role), run: () => navigate(ROUTES.ADMIN.USERS, { state: { create: true } }) },
    { title: 'Review Claims', icon: FileText, allowed: canOpen('/admin/claims', user?.role), run: () => navigate(ROUTES.ADMIN.CLAIMS) },
    { title: 'Generate Report', icon: BarChart3, allowed: true, run: () => downloadReport(data) },
  ];

  return (
    <div className="admin-dashboard-div">
      <PageHeader
        title={`Welcome back, ${user?.firstName || 'Admin'}!`}
        description="Monitor your insurance business operations and analytics"
        actions={
          <div className="admin-dashboard-div-2">
            <Button variant="outline" onClick={reload}><RefreshCw className="admin-dashboard-refresh-cw" /> Refresh</Button>
            <Button onClick={() => downloadReport(data)}><Download className="admin-dashboard-refresh-cw" /> Export PDF</Button>
          </div>
        }
      />
      <StatGrid
        stats={[
          { label: 'Total users', value: stats.totalUsers, icon: Users, color: 'admin-dashboard-stat-grid', note: `+${stats.userGrowth}% this month` },
          { label: 'Active policies', value: stats.activePolicies, icon: Shield, color: 'admin-dashboard-stat-grid-2', note: `+${stats.policyGrowth}% this month` },
          { label: 'Pending claims', value: stats.pendingClaims, icon: FileText, color: 'admin-dashboard-stat-grid-3', note: `Avg ${stats.averageClaimTime} days` },
          { label: 'Monthly revenue', value: money(stats.monthlyRevenue), icon: DollarSign, color: 'admin-dashboard-stat-grid-4', note: 'Completed payments' },
        ]}
      />
      <p className="admin-dashboard-p">Drag a card onto another to swap their places.</p>
      <Insights
        cards={[
          { id: 'user-activity', size: 'admin-dashboard-insights', content: (
        <Card title="User activity">
          <Meter label="Active users" value={stats.activeUsers} percent={activeShare} color="dashboard-meter-teal" note={`${stats.totalUsers - stats.activeUsers} inactive`} />
        </Card>
          ) },
          { id: 'claim-resolution', size: 'admin-dashboard-insights', content: (
        <Card title="Claim resolution">
          <Meter label="Resolution rate" value={`${stats.totalClaims} claims`} percent={stats.claimResolutionRate} color="dashboard-meter-indigo" note="filed in total" />
        </Card>
          ) },
          { id: 'revenue-totals', size: 'admin-dashboard-insights', content: (
        <Card title="Revenue">
          <p className="admin-dashboard-p-2">Total: <strong>{money(stats.totalRevenue)}</strong></p>
          <p className="admin-dashboard-p-2">This month: <strong>{money(stats.monthlyRevenue)}</strong></p>
          <p className="admin-dashboard-p-2">Average per policy: <strong>{money(stats.totalRevenue / (stats.totalPolicies || 1))}</strong></p>
        </Card>
          ) },
        ]}
      />
      <Card title="Quick actions">
        <div className="admin-dashboard-div-3">
          {quickActions.filter((a) => a.allowed).map(({ title, icon: Icon, run }) => (
            <button key={title} onClick={run} className="admin-dashboard-button">
              <Icon className="admin-dashboard-icon" />
              <span className="admin-dashboard-span">{title}</span>
            </button>
          ))}
        </div>
      </Card>
      <Card title="Recent activity">
        <Table
          rows={recentActivity as any[]}
          empty="No recent activity."
          columns={[
            ['When', (a) => day(a.timestamp), { minWidth: 140 }],
            ['Who', (a) => <strong>{a.user}</strong>],
            ['Activity', (a) => a.description, { minWidth: 240, flex: 2 }],
            ['Amount', (a) => (a.amount ? money(a.amount) : '')],
          ]}
        />
      </Card>
    </div>
  );
};

export default AdminDashboard;
