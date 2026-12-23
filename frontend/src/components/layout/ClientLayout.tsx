import React from 'react';
import { CreditCard, FileText, FolderOpen, Home, Shield, User } from 'lucide-react';
import BaseLayout from '@/components/common/BaseLayout';

const items = [
  { to: '/client', label: 'Home', icon: Home },
  { to: '/client/policies', label: 'Policies', icon: Shield },
  { to: '/client/claims', label: 'Claims', icon: FileText },
  { to: '/client/payments', label: 'Payments', icon: CreditCard },
  { to: '/client/documents', label: 'Documents', icon: FolderOpen },
  { to: '/client/profile', label: 'Profile', icon: User },
];

const ClientLayout: React.FC = () => <BaseLayout subtitle="Client Portal" items={items} />;

export default ClientLayout;
