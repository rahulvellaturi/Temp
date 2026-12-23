import React, { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api';
import Card from '@/components/common/Card';
import Button from '@/components/common/Button';
import PageHeader from '@/components/common/PageHeader';
import { toast } from '@/components/ui/toaster';
import { useAppSelector } from '@/hooks/useAppDispatch';
import { canUnderwrite, roleName } from '@/lib/permissions';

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

  return (
    <div className="space-y-4">
      <PageHeader title="Underwriting" description="Policy change requests from clients" />
      {requests.length === 0 && <Card className="p-8 text-center text-neutral-500">No requests to review.</Card>}
      {requests.map((r) => (
        <Card key={r.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-semibold text-neutral-800">
              {r.requestType} · {r.policy?.policyNumber}
            </p>
            <p className="text-sm text-neutral-600">
              {r.user?.firstName} {r.user?.lastName} · {new Date(r.submittedAt).toLocaleDateString()} ·{' '}
              {roleName(r.status)}
            </p>
          </div>
          {r.status === 'PENDING' && canUnderwrite(role) && (
            <div className="flex gap-2">
              <Button size="sm" onClick={() => decide(r.id, 'APPROVED')}>Approve</Button>
              <Button size="sm" variant="outline" onClick={() => decide(r.id, 'REJECTED')}>Reject</Button>
            </div>
          )}
        </Card>
      ))}
    </div>
  );
};

export default Underwriting;
