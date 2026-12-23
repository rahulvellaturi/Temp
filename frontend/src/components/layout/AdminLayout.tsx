import React from 'react';
import { ClipboardCheck, FileText, History, LayoutDashboard, Shield, Users } from 'lucide-react';
import BaseLayout from '@/components/common/BaseLayout';
import { useAppSelector } from '@/hooks/useAppDispatch';
import { canOpen } from '@/lib/permissions';

const items = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/admin/users', label: 'Users', icon: Users },
  { to: '/admin/policies', label: 'Policies', icon: Shield },
  { to: '/admin/claims', label: 'Claims', icon: FileText },
  { to: '/admin/underwriting', label: 'Underwriting', icon: ClipboardCheck },
  { to: '/admin/audit', label: 'Audit log', icon: History },
];

const AdminLayout: React.FC = () => {
  const role = useAppSelector((state) => state.auth.user?.role);
  return <BaseLayout subtitle="Staff Portal" items={items.filter(({ to }) => canOpen(to, role))} />;
};

export default AdminLayout;
