import React from 'react';
import { LucideIcon } from 'lucide-react';
import Card from '@/components/common/Card';
import SwapGrid from './SwapGrid';

export interface Stat {
  label: string;
  value: React.ReactNode;
  icon: LucideIcon;
  color?: string;
  note?: string;
}

const StatGrid: React.FC<{ stats: Stat[] }> = ({ stats }) => (
  <SwapGrid
    storageKey={`assureme-stats-${stats.map((s) => s.label).join('|')}`}
    className="grid-cols-2 gap-3 sm:gap-6 xl:grid-cols-4"
    items={stats.map(({ label, value, icon: Icon, color = 'text-indigo-500', note }) => ({
      id: label,
      size: 'h-32',
      content: (
        <Card className="p-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-medium leading-tight text-neutral-600">{label}</p>
            <Icon className={`h-6 w-6 shrink-0 ${color}`} />
          </div>
          {/* The value gets the card's full width, so amounts are not cut off */}
          <p className="truncate text-xl font-bold text-neutral-900 2xl:text-2xl">{value}</p>
          {note && <p className="line-clamp-2 text-xs text-neutral-500">{note}</p>}
        </Card>
      ),
    }))}
  />
);

export default StatGrid;
