import React, { useState } from 'react';
import { Bell, Shield, User } from 'lucide-react';
import PageHeader from '@/components/common/PageHeader';
import ProfileTab from './profile/ProfileTab';
import SecurityTab from './profile/SecurityTab';
import NotificationsTab from './profile/NotificationsTab';

const TABS = [
  { label: 'Profile Information', icon: User, Panel: ProfileTab },
  { label: 'Security', icon: Shield, Panel: SecurityTab },
  { label: 'Notifications', icon: Bell, Panel: NotificationsTab },
];

const Profile: React.FC = () => {
  const [active, setActive] = useState(0);
  const { Panel } = TABS[active];
  return (
    <div className="space-y-6">
      <PageHeader title="Profile Settings" description="Manage your account information and preferences" />
      <div className="flex flex-wrap gap-2 border-b border-neutral-200">
        {TABS.map(({ label, icon: Icon }, index) => (
          <button
            key={label}
            onClick={() => setActive(index)}
            className={`view-toggle-button ${index === active ? 'view-toggle-button-active' : 'view-toggle-button-inactive'} flex items-center gap-2 border-b-2 px-4 py-2 text-sm font-medium`}
          >
            <Icon className="h-4 w-4" /> {label}
          </button>
        ))}
      </div>
      <Panel />
    </div>
  );
};

export default Profile;
