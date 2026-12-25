import React from 'react';
import { LucideIcon } from 'lucide-react';
import Card from '@/components/common/Card';

export interface Stat {
  label: string;
  value: React.ReactNode;
  icon: LucideIcon;
  color?: string;
  note?: string;
}

const StatGrid: React.FC<{ stats: Stat[] }> = ({ stats }) => (
  <div className="grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-4">
    {stats.map(({ label, value, icon: Icon, color = 'text-indigo-500', note }) => (
      <Card key={label} className="p-4 sm:p-6">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-sm font-medium text-neutral-600">{label}</p>
            <p className="truncate text-xl font-bold text-neutral-900 sm:text-2xl">{value}</p>
            {note && <p className="text-xs text-neutral-500">{note}</p>}
          </div>
          <Icon className={`h-7 w-7 shrink-0 ${color}`} />
        </div>
      </Card>
    ))}
  </div>
);

export default StatGrid;
