import React from 'react';
import { LucideIcon } from 'lucide-react';
import './EmptyState.css';

const EmptyState: React.FC<{ icon: LucideIcon; title: string; children?: React.ReactNode }> = ({
  icon: Icon,
  title,
  children,
}) => (
  <div className="empty-state-div">
    <Icon className="empty-state-icon" />
    <h3 className="empty-state-h3">{title}</h3>
    <div className="empty-state-div-2">{children}</div>
  </div>
);

export default EmptyState;
