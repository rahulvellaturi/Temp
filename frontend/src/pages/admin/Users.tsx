import React, { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Download, Edit, Eye, Plus, Shield, UserCheck, Users as UsersIcon } from 'lucide-react';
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
import { canManage, roleName, STAFF_ROLES } from '@/lib/permissions';
import { day, money, options } from '@/lib/format';
import { downloadPdf } from '@/lib/pdf';
import { fetchAdminUsers } from '@/services/portalService';
import UserModal, { AdminUser } from './users/UserModal';
import UserFormModal from './users/UserFormModal';
import './Users.css';

const ROLES = ['CLIENT', ...STAFF_ROLES];

const exportUsers = (users: AdminUser[]) =>
  downloadPdf(
    'assureme-users',
    'User list',
    users.map((u) => [`${u.firstName} ${u.lastName}`, u.email, roleName(u.role), u.status, u.policiesCount]),
    ['Name', 'Email', 'Role', 'Status', 'Policies']
  );

const Users: React.FC = () => {
  const manager = canManage(useAppSelector((state) => state.auth.user?.role));
  const wantsCreate = Boolean((useLocation().state as { create?: boolean } | null)?.create);
  const { items, loading, reload } = useList<AdminUser>(fetchAdminUsers, 'users');
  const [viewing, setViewing] = useState<AdminUser | null>(null);
  // null = closed, {} = new account, a user = edit that account
  const [editing, setEditing] = useState<Partial<AdminUser> | null>(wantsCreate && manager ? {} : null);
  const { rows, bar } = useFilter(items, (u) => `${u.firstName} ${u.lastName} ${u.email}`, [
    { label: 'Role', options: ROLES.map((r) => [r, roleName(r)]), value: (u) => u.role },
    { label: 'Status', options: options(['ACTIVE', 'INACTIVE']), value: (u) => u.status },
  ]);

  if (loading) return <PageLoader />;

  return (
    <div className="users-div">
      <PageHeader
        title="User Management"
        description="Manage client and staff accounts"
        actions={
          <div className="users-div-2">
            <Button variant="outline" onClick={() => exportUsers(rows)}>
              <Download className="users-download" /> Export PDF
            </Button>
            {manager && (
              <Button onClick={() => setEditing({})}>
                <Plus className="users-download" /> Add User
              </Button>
            )}
          </div>
        }
      />
      <StatGrid
        stats={[
          { label: 'Total users', value: items.length, icon: UsersIcon, color: 'users-stat-grid' },
          { label: 'Active', value: items.filter((u) => u.status === 'ACTIVE').length, icon: UserCheck, color: 'users-stat-grid-2' },
          { label: 'Clients', value: items.filter((u) => u.role === 'CLIENT').length, icon: UsersIcon, color: 'users-stat-grid-3' },
          { label: 'Staff', value: items.filter((u) => u.role !== 'CLIENT').length, icon: Shield, color: 'users-stat-grid-4' },
        ]}
      />
      <FilterBar {...bar} placeholder="Name or email..." />
      <Card title={`Users (${rows.length})`}>
        <Table
          rows={rows}
          empty="No users match these filters."
          columns={[
            ['User', (u) => (
              <>
                <p className="users-p">{u.firstName} {u.lastName}</p>
                {u.role === 'CLIENT' && <p className="users-p-2">{u.policiesCount} policies • {money(u.totalPremiums)}</p>}
              </>
            )],
            ['Contact', (u) => <><p>{u.email}</p><p className="users-p-2">{u.phone}</p></>],
            ['Role', (u) => roleName(u.role)],
            ['Status', (u) => <StatusBadge status={u.status} />],
            ['Joined', (u) => day(u.dateJoined)],
            ['Actions', (u) => (
              <div className="users-div-3">
                <Button variant="outline" size="sm" aria-label="View" onClick={() => setViewing(u)}><Eye className="users-eye" /></Button>
                {manager && <Button variant="outline" size="sm" aria-label="Edit" onClick={() => setEditing(u)}><Edit className="users-eye" /></Button>}
              </div>
            )],
          ]}
        />
      </Card>
      {viewing && (
        <UserModal
          user={viewing}
          manager={manager}
          onClose={() => setViewing(null)}
          onEdit={() => {
            setEditing(viewing);
            setViewing(null);
          }}
          onChanged={reload}
        />
      )}
      {editing && <UserFormModal user={editing} onClose={() => setEditing(null)} onSaved={reload} />}
    </div>
  );
};

export default Users;
