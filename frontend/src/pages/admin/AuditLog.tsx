import React, { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import Card from '@/components/common/Card';
import PageHeader from '@/components/common/PageHeader';
import Table from '@/components/kit/Table';
import { toast } from '@/components/ui/toaster';
import { roleName } from '@/lib/permissions';
import './AuditLog.css';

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
    <div className="audit-log-div">
      <PageHeader title="Audit log" description="The last 100 changes made by staff" />
      <Card>
        <Table
          rows={logs}
          empty="No changes recorded yet."
          columns={[
            ['When', (log) => new Date(log.timestamp).toLocaleString(), { minWidth: 200 }],
            ['Who', (log) => log.actor],
            ['Action', (log) => roleName(log.action)],
            ['Record', (log) => log.target, { flex: 2 }],
          ]}
        />
      </Card>
    </div>
  );
};

export default AuditLog;
