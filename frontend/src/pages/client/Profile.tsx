import React, { useState } from 'react';
import { Bell, Shield, User } from 'lucide-react';
import PageHeader from '@/components/common/PageHeader';
import ProfileTab from './profile/ProfileTab';
import SecurityTab from './profile/SecurityTab';
import NotificationsTab from './profile/NotificationsTab';
import './Profile.css';

const TABS = [
  { label: 'Profile Information', icon: User, Panel: ProfileTab },
  { label: 'Security', icon: Shield, Panel: SecurityTab },
  { label: 'Notifications', icon: Bell, Panel: NotificationsTab },
];

const Profile: React.FC = () => {
  const [active, setActive] = useState(0);
  const { Panel } = TABS[active];
  return (
    <div className="profile-div">
      <PageHeader title="Profile Settings" description="Manage your account information and preferences" />
      <div className="profile-div-2">
        {TABS.map(({ label, icon: Icon }, index) => (
          <button
            key={label}
            onClick={() => setActive(index)}
            className={`view-toggle-button ${index === active ? 'view-toggle-button-active' : 'view-toggle-button-inactive'} profile-button`}
          >
            <Icon className="profile-icon" /> {label}
          </button>
        ))}
      </div>
      <Panel />
    </div>
  );
};

export default Profile;
