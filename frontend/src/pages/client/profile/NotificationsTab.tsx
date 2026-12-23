import React, { useState } from 'react';
import Card from '@/components/common/Card';

const CHOICES = {
  emailNotifications: 'Email notifications',
  smsNotifications: 'SMS notifications',
  policyUpdates: 'Policy updates',
  paymentReminders: 'Payment reminders',
  claimUpdates: 'Claim updates',
  marketingEmails: 'Marketing emails',
};
const KEY = 'assureme-notification-choices';
const DEFAULTS = { emailNotifications: true, policyUpdates: true, paymentReminders: true, claimUpdates: true };

const NotificationsTab: React.FC = () => {
  const [on, setOn] = useState<Record<string, boolean>>(() => JSON.parse(localStorage.getItem(KEY) ?? 'null') ?? DEFAULTS);
  const toggle = (name: string) => {
    const next = { ...on, [name]: !on[name] };
    localStorage.setItem(KEY, JSON.stringify(next));
    setOn(next);
  };

  return (
    <Card title="Notification preferences">
      <p className="mb-3 text-sm text-neutral-500">Saved in this browser. Email and SMS delivery is not connected yet.</p>
      {Object.entries(CHOICES).map(([name, text]) => (
        <label key={name} className="flex items-center justify-between border-b border-neutral-100 py-3">
          {text}
          <input type="checkbox" className="h-5 w-5" checked={Boolean(on[name])} onChange={() => toggle(name)} />
        </label>
      ))}
    </Card>
  );
};

export default NotificationsTab;
