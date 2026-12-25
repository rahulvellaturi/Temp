import React, { useEffect, useState } from 'react';
import Card from '@/components/common/Card';
import { api } from '@/lib/api';
import { attempt } from '@/lib/attempt';

const CHOICES = { ALL: 'Email notifications', POLICY: 'Policy updates', PAYMENT: 'Payments', CLAIM: 'Claim updates' };

const NotificationsTab: React.FC = () => {
  const [off, setOff] = useState<string[]>([]);

  useEffect(() => {
    api.get('/users/preferences').then((r) => setOff(r.data.emailOff)).catch(() => undefined);
  }, []);

  const toggle = (name: string) => {
    const emailOff = off.includes(name) ? off.filter((n) => n !== name) : [...off, name];
    attempt(async () => {
      setOff((await api.put('/users/preferences', { emailOff })).data.emailOff);
    }, 'Preferences saved', 'Preferences not saved');
  };

  return (
    <Card title="Notification preferences">
      <p className="mb-3 text-sm text-neutral-500">Choose which e-mails you get. In-app notifications are always on.</p>
      {Object.entries(CHOICES).map(([name, text]) => (
        <label key={name} className="flex items-center justify-between border-b border-neutral-100 py-3">
          {text}
          <input type="checkbox" className="h-5 w-5" checked={!off.includes(name)} onChange={() => toggle(name)} />
        </label>
      ))}
    </Card>
  );
};

export default NotificationsTab;
