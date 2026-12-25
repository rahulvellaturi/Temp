import React from 'react';
import { LucideIcon } from 'lucide-react';
import Card from '@/components/common/Card';
import SwapGrid from './SwapGrid';
import './StatGrid.css';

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
    className="stat-grid-swap-grid"
    items={stats.map(({ label, value, icon: Icon, color = 'stat-grid-swap-grid-2', note }) => ({
      id: label,
      size: 'stat-grid-swap-grid-3',
      content: (
        <Card className="stat-grid-card">
          <div className="stat-grid-div">
            <p className="stat-grid-p">{label}</p>
            <Icon className={`stat-grid-icon ${color}`} />
          </div>
          {/* The value gets the card's full width, so amounts are not cut off */}
          <p className="stat-grid-p-2 2xl:text-2xl">{value}</p>
          {note && <p className="stat-grid-p-3">{note}</p>}
        </Card>
      ),
    }))}
  />
);

export default StatGrid;
