import React from 'react';
import { LucideIcon } from 'lucide-react';

const EmptyState: React.FC<{ icon: LucideIcon; title: string; children?: React.ReactNode }> = ({
  icon: Icon,
  title,
  children,
}) => (
  <div className="py-10 text-center">
    <Icon className="mx-auto mb-3 h-12 w-12 text-neutral-300" />
    <h3 className="mb-2 text-lg font-medium text-neutral-900">{title}</h3>
    <div className="text-neutral-600">{children}</div>
  </div>
);

export default EmptyState;
