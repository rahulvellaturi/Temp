import React from 'react';
import { DEMO_USER_CREDENTIALS } from '@/config/demoUsers';
import './DemoAccounts.css';

const DemoAccounts: React.FC<{ onPick: (account: { email: string; password: string }) => void }> = ({ onPick }) => (
  <div className="demo-accounts-div panel">
    <p className="demo-accounts-p">Demo accounts (click to fill)</p>
    <ul className="demo-accounts-ul">
      {DEMO_USER_CREDENTIALS.map(({ email, password, label, portal, about }) => (
        <li key={email}>
          <button
            type="button"
            onClick={() => onPick({ email, password })}
            className="demo-accounts-button"
          >
            <span className="demo-accounts-span">{label}</span>
            <span className="demo-accounts-span-2">{about}</span>
            <span className="demo-accounts-span-3">
              {email} / {password} → {portal} portal
            </span>
          </button>
        </li>
      ))}
    </ul>
  </div>
);

export default DemoAccounts;
