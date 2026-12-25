import React from 'react';
import { z } from 'zod';
import FormDialog from '@/components/kit/FormDialog';
import type { Field } from '@/components/kit/AutoForm';
import { attempt } from '@/lib/attempt';
import { US_STATES } from '@/lib/format';
import { roleName, STAFF_ROLES } from '@/lib/permissions';
import { userSchemas } from '@/lib/validations';
import { createAdminUser, updateAdminUser } from '@/services/portalService';
import type { AdminUser } from './UserModal';

const ROLES = ['CLIENT', ...STAFF_ROLES] as [string, ...string[]];
const createSchema = userSchemas.updateProfile.extend({ role: z.enum(ROLES), password: z.string().min(8, 'At least 8 characters') });
const NAMES = ['firstName', 'lastName', 'email', 'phone', 'address', 'city', 'state', 'zipCode'] as const;

interface Props {
  user: Partial<AdminUser>;
  onClose: () => void;
  onSaved: () => unknown;
}

const UserFormModal: React.FC<Props> = ({ user, onClose, onSaved }) => {
  const creating = !user.id;
  const newAccount = () => creating;
  const fields: Field[] = [
    { name: 'firstName', label: 'First name', required: true },
    { name: 'lastName', label: 'Last name', required: true },
    { name: 'email', label: 'Email', type: 'email', required: true },
    { name: 'phone', label: 'Phone', type: 'tel' },
    { name: 'role', label: 'Role', type: 'select', required: true, options: ROLES.map((r) => [r, roleName(r)]), show: newAccount },
    { name: 'password', label: 'Temporary password', type: 'password', required: true, autoComplete: 'new-password', show: newAccount },
    { name: 'address', label: 'Street address', wide: true },
    { name: 'city', label: 'City' },
    { name: 'state', label: 'State', type: 'select', options: US_STATES, placeholder: 'Select state' },
    { name: 'zipCode', label: 'ZIP code' },
  ];

  const save = async (data: object) => {
    const saved = await attempt(
      async () => {
        await (creating ? createAdminUser(data) : updateAdminUser(user.id as string, data));
        await onSaved();
      },
      creating ? 'User created' : 'User updated',
      'User not saved'
    );
    if (saved) onClose();
  };

  return (
    <FormDialog
      title={creating ? 'Add User' : 'Edit User'}
      fields={fields}
      schema={creating ? createSchema : userSchemas.updateProfile}
      values={{ ...Object.fromEntries(NAMES.map((n) => [n, user[n] ?? ''])), ...(creating && { role: 'CLIENT', password: '' }) }}
      onSubmit={save}
      onCancel={onClose}
      submitText={creating ? 'Create User' : 'Save Changes'}
    />
  );
};

export default UserFormModal;
