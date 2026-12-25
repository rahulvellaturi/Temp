import React, { useState } from 'react';
import { Download, Key } from 'lucide-react';
import Card from '@/components/common/Card';
import Button from '@/components/common/Button';
import FormDialog from '@/components/kit/FormDialog';
import { useAppDispatch, useAppSelector } from '@/hooks/useAppDispatch';
import { changePassword } from '@/store/slices/authSlice';
import { authSchemas } from '@/lib/validations';
import { attempt } from '@/lib/attempt';
import { label } from '@/lib/format';
import { downloadPdf } from '@/lib/pdf';
import TwoFactor from './TwoFactor';

const SecurityTab: React.FC = () => {
  const dispatch = useAppDispatch();
  const user = useAppSelector((state) => state.auth.user);
  const [changing, setChanging] = useState(false);

  const downloadData = () =>
    downloadPdf(
      'assureme-account-data',
      'Account data',
      Object.entries(user ?? {})
        .filter(([, value]) => value !== null && value !== '' && typeof value !== 'object')
        .map(([key, value]) => [label(key.replace(/([A-Z])/g, '_$1')), String(value)])
    );

  const change = async (data: any) => {
    const done = await attempt(() => dispatch(changePassword(data)).unwrap(), 'Password changed', 'Password not changed');
    if (done) setChanging(false);
  };

  const rows = [
    { title: 'Password', note: 'Use a strong password you do not use elsewhere.', icon: Key, button: 'Change Password', run: () => setChanging(true) },
    { title: 'Download account data', note: 'Your account details as a PDF.', icon: Download, button: 'Download PDF', run: downloadData },
  ];

  return (
    <Card title="Security & data">
      {rows.map(({ title, note, icon: Icon, button, run }) => (
        <div key={title} className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-100 py-3">
          <div>
            <h4 className="font-medium">{title}</h4>
            <p className="text-sm text-neutral-600">{note}</p>
          </div>
          <Button variant="outline" onClick={run}>
            <Icon className="mr-2 h-4 w-4" /> {button}
          </Button>
        </div>
      ))}
      <TwoFactor />
      <p className="pt-3 text-sm text-neutral-500">To delete your account, contact support.</p>
      {changing && (
        <FormDialog
          title="Change Password"
          columns={1}
          fields={[
            { name: 'currentPassword', label: 'Current password', type: 'password', required: true },
            { name: 'newPassword', label: 'New password', type: 'password', required: true },
            { name: 'confirmPassword', label: 'Confirm new password', type: 'password', required: true },
          ]}
          schema={authSchemas.changePassword}
          values={{ currentPassword: '', newPassword: '', confirmPassword: '' }}
          onSubmit={change}
          onCancel={() => setChanging(false)}
          submitText="Change Password"
        />
      )}
    </Card>
  );
};

export default SecurityTab;
