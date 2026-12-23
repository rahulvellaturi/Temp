import React from 'react';
import { DEMO_USER_CREDENTIALS } from '@/config/demoUsers';

const DemoAccounts: React.FC<{ onPick: (account: { email: string; password: string }) => void }> = ({ onPick }) => (
  <div className="rounded-lg border border-neutral-200 p-4 text-sm">
    <p className="mb-2 font-medium">Demo accounts (click to fill)</p>
    <ul className="space-y-2">
      {DEMO_USER_CREDENTIALS.map(({ email, password, label, portal, about }) => (
        <li key={email}>
          <button
            type="button"
            onClick={() => onPick({ email, password })}
            className="w-full rounded-md border border-neutral-200 px-3 py-2 text-left hover:border-primary hover:bg-primary/5"
          >
            <span className="block font-medium">{label}</span>
            <span className="block text-sm text-neutral-700">{about}</span>
            <span className="block text-xs text-neutral-500">
              {email} / {password} → {portal} portal
            </span>
          </button>
        </li>
      ))}
    </ul>
  </div>
);

export default DemoAccounts;
