import React, { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import Card from '@/components/common/Card';
import PageHeader from '@/components/common/PageHeader';
import { toast } from '@/components/ui/toaster';
import { roleName } from '@/lib/permissions';

interface Entry {
  id: string;
  actor: string;
  action: string;
  target: string;
  timestamp: string;
}

const AuditLog: React.FC = () => {
  const [logs, setLogs] = useState<Entry[]>([]);

  useEffect(() => {
    api
      .get('/admin/audit-logs')
      .then(({ data }) => setLogs(data.logs))
      .catch((error) => toast.error('Could not load the audit log', error.message));
  }, []);

  return (
    <div className="space-y-4">
      <PageHeader title="Audit log" description="The last 100 changes made by staff" />
      <Card className="p-4">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b text-left text-neutral-500">
              <th className="p-2">When</th>
              <th className="p-2">Who</th>
              <th className="p-2">Action</th>
              <th className="p-2">Record</th>
            </tr>
          </thead>
          <tbody>
            {logs.map((log) => (
              <tr key={log.id} className="border-b">
                <td className="p-2">{new Date(log.timestamp).toLocaleString()}</td>
                <td className="p-2">{log.actor}</td>
                <td className="p-2">{roleName(log.action)}</td>
                <td className="p-2">{log.target}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {logs.length === 0 && <p className="p-6 text-center text-neutral-500">No changes recorded yet.</p>}
      </Card>
    </div>
  );
};

export default AuditLog;
