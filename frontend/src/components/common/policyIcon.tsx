import React from 'react';
import { Activity, Car, Heart, Home, Shield } from 'lucide-react';
import './policyIcon.css';

const ICONS: Record<string, React.ElementType> = { AUTO: Car, HOME: Home, LIFE: Heart, HEALTH: Activity };

export const getPolicyIcon = (type: string, className = 'policy-icon-get-policy-icon') => {
  const Icon = ICONS[type.toUpperCase()] ?? Shield;
  return <Icon className={className} />;
};
