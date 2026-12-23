import React from 'react';
import { NavLink } from 'react-router-dom';
import BaseLayout from '@/components/common/BaseLayout';
import { useAppSelector } from '@/hooks/useAppDispatch';
import { canOpen } from '@/lib/permissions';

const AdminLayout: React.FC = () => {
  const role = useAppSelector((state) => state.auth.user?.role);
  const navigation = (
    <nav className="flex space-x-4">
      {[
        { to: '/admin', label: 'Dashboard' },
        { to: '/admin/users', label: 'Users' },
        { to: '/admin/policies', label: 'Policies' },
        { to: '/admin/claims', label: 'Claims' }
      ].filter(({ to }) => canOpen(to, role)).map(({ to, label }) => (
        <NavLink
          key={to}
          to={to}
          className={({ isActive }) =>
            `text-sm font-medium transition-colors ${
              isActive 
                ? 'text-primary border-b-2 border-primary' 
                : 'text-neutral-600 hover:text-neutral-800'
            }`
          }
          end={to === '/admin'}
        >
          {label}
        </NavLink>
      ))}
    </nav>
  );

  return (
    <BaseLayout
      title="AssureMe"
      subtitle="Admin Portal"
      navigation={navigation}
    />
  );
};

export default AdminLayout;