import React, { useState } from 'react';
import { Edit, X } from 'lucide-react';
import Card from '@/components/common/Card';
import Button from '@/components/common/Button';
import AutoForm, { Field } from '@/components/kit/AutoForm';
import { useAppDispatch, useAppSelector } from '@/hooks/useAppDispatch';
import { updateProfile } from '@/store/slices/authSlice';
import { userSchemas } from '@/lib/validations';
import { attempt } from '@/lib/attempt';
import { US_STATES } from '@/lib/format';
import './ProfileTab.css';

const FIELDS: Field[] = [
  { name: 'firstName', label: 'First name', required: true },
  { name: 'lastName', label: 'Last name', required: true },
  { name: 'email', label: 'Email address', type: 'email', locked: true, hint: 'Contact support to change your sign-in email.' },
  { name: 'phone', label: 'Phone number', type: 'tel' },
  { name: 'address', label: 'Street address', wide: true },
  { name: 'city', label: 'City' },
  { name: 'state', label: 'State', type: 'select', options: US_STATES, placeholder: 'Select state' },
  { name: 'zipCode', label: 'ZIP code' },
];

const ProfileTab: React.FC = () => {
  const dispatch = useAppDispatch();
  const user = useAppSelector((state) => state.auth.user);
  const [editing, setEditing] = useState(false);
  const values = Object.fromEntries(FIELDS.map((f) => [f.name, (user as any)?.[f.name] ?? '']));

  const save = async (data: any) => {
    const saved = await attempt(() => dispatch(updateProfile(data)).unwrap(), 'Profile updated', 'Profile not updated');
    if (saved) setEditing(false);
  };

  return (
    <Card title="Personal information">
      <div className="profile-tab-div">
        <Button variant="outline" onClick={() => setEditing(!editing)}>
          {editing ? <X className="profile-tab-x" /> : <Edit className="profile-tab-x" />}
          {editing ? 'Cancel' : 'Edit Profile'}
        </Button>
      </div>
      {/* Remounting on cancel throws away unsaved edits. */}
      <AutoForm
        key={String(editing)}
        fields={FIELDS}
        schema={userSchemas.updateProfile}
        values={values}
        onSubmit={save}
        submitText="Save Changes"
        disabled={!editing}
      />
    </Card>
  );
};

export default ProfileTab;
