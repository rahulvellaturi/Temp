import React, { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api';
import Card from '@/components/common/Card';
import Button from '@/components/common/Button';
import PageHeader from '@/components/common/PageHeader';
import StatusBadge from '@/components/common/StatusBadge';
import Table, { Column } from '@/components/kit/Table';
import { toast } from '@/components/ui/toaster';
import { useAppSelector } from '@/hooks/useAppDispatch';
import { canUnderwrite } from '@/lib/permissions';
import './Underwriting.css';

interface ChangeRequest {
  id: string;
  requestType: string;
  status: string;
  submittedAt: string;
  user?: { firstName: string; lastName: string };
  policy?: { policyNumber: string };
}

const Underwriting: React.FC = () => {
  const role = useAppSelector((state) => state.auth.user?.role);
  const [requests, setRequests] = useState<ChangeRequest[]>([]);

  const load = useCallback(async () => {
    try {
      setRequests((await api.get('/admin/policy-requests', { params: { limit: 100 } })).data.requests);
    } catch (error: any) {
      toast.error('Could not load requests', error.message);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const decide = async (id: string, status: 'APPROVED' | 'REJECTED') => {
    try {
      await api.put(`/admin/policy-requests/${id}/status`, { status });
      await load();
    } catch (error: any) {
      toast.error('Decision not saved', error.message);
    }
  };

  const columns: Column<ChangeRequest>[] = [
    ['Request', (r) => <span className="underwriting-span">{r.requestType}</span>],
    ['Policy', (r) => r.policy?.policyNumber],
    ['Client', (r) => `${r.user?.firstName ?? ''} ${r.user?.lastName ?? ''}`],
    ['Submitted', (r) => new Date(r.submittedAt).toLocaleDateString()],
    ['Status', (r) => <StatusBadge status={r.status} />],
  ];
  if (canUnderwrite(role)) {
    columns.push(['Actions', (r) => r.status === 'PENDING' && (
      <div className="underwriting-div">
        <Button size="sm" onClick={() => decide(r.id, 'APPROVED')}>Approve</Button>
        <Button size="sm" variant="outline" onClick={() => decide(r.id, 'REJECTED')}>Reject</Button>
      </div>
    ), { minWidth: 210 }]);
  }

  return (
    <div className="underwriting-div-2">
      <PageHeader title="Underwriting" description="Policy change requests from clients" />
      <Card>
        <Table rows={requests} empty="No requests to review." columns={columns} />
      </Card>
    </div>
  );
};

export default Underwriting;
