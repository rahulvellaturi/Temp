import React from 'react';
import { Activity, Car, Heart, Home, Shield } from 'lucide-react';

const ICONS: Record<string, React.ElementType> = { AUTO: Car, HOME: Home, LIFE: Heart, HEALTH: Activity };

export const getPolicyIcon = (type: string, className = 'h-4 w-4') => {
  const Icon = ICONS[type.toUpperCase()] ?? Shield;
  return <Icon className={className} />;
};
