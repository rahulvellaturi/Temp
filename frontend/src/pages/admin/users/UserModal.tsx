import React from 'react';
import Button from '@/components/common/Button';
import Dialog from '@/components/kit/Dialog';
import Details from '@/components/kit/Details';
import { attempt } from '@/lib/attempt';
import { day, money } from '@/lib/format';
import { roleName } from '@/lib/permissions';
import { fetchAdminUsers, setUserActive } from '@/services/portalService';
import './UserModal.css';

export type AdminUser = Awaited<ReturnType<typeof fetchAdminUsers>>[number];

interface Props {
  user: AdminUser;
  manager: boolean;
  onClose: () => void;
  onEdit: () => void;
  onChanged: () => unknown;
}

const UserModal: React.FC<Props> = ({ user, manager, onClose, onEdit, onChanged }) => {
  const active = user.status === 'ACTIVE';
  const toggle = async () => {
    const done = await attempt(
      async () => {
        await setUserActive(user.id, !active);
        await onChanged();
      },
      active ? 'User suspended' : 'User activated',
      'Status not changed'
    );
    if (done) onClose();
  };

  return (
    <Dialog title={`${user.firstName} ${user.lastName}`} subtitle={roleName(user.role)} onClose={onClose}>
      <Details
        title="Contact"
        pairs={[
          ['Email', user.email],
          ['Phone', user.phone],
          ['Address', [user.address, user.city, user.state, user.zipCode].filter(Boolean).join(', ')],
          ['Status', user.status],
          ['Joined', day(user.dateJoined)],
        ]}
      />
      {user.role === 'CLIENT' && (
        <Details
          title="Account"
          pairs={[['Policies', user.policiesCount], ['Claims', user.claimsCount], ['Total premiums', money(user.totalPremiums)]]}
        />
      )}
      {manager && (
        <div className="user-modal-div">
          <Button variant="outline" onClick={toggle}>{active ? 'Suspend' : 'Activate'}</Button>
          <Button onClick={onEdit}>Edit User</Button>
        </div>
      )}
    </Dialog>
  );
};

export default UserModal;
