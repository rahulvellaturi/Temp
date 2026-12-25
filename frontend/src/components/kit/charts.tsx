import React from 'react';
import Card from '@/components/common/Card';

/** Shared chrome so every chart reads the same way. */
export const ChartCard: React.FC<{ title: string; aside?: React.ReactNode; children: React.ReactNode }> = ({ title, aside, children }) => (
  <Card className="p-5">
    <div className="mb-2 flex items-start justify-between gap-2">
      <h3 className="font-semibold text-neutral-800">{title}</h3>
      {aside}
    </div>
    {children}
  </Card>
);

interface TipProps {
  active?: boolean;
  payload?: { value: number; payload: any }[];
  label?: string;
  title?: (label: string) => string;
  value?: (value: number) => string;
}

export const ChartTip: React.FC<TipProps> = ({ active, payload, label, title = (l) => l, value = String }) =>
  active && payload?.length ? (
    <div className="rounded-xl border border-neutral-200 bg-white px-3 py-2 text-xs shadow-lg">
      <p className="text-neutral-500">{title(label ?? payload[0].payload.name)}</p>
      <p className="text-base font-bold text-neutral-900">{value(payload[0].value)}</p>
    </div>
  ) : null;

export const axis = { axisLine: false, tickLine: false, tick: { fill: '#64748b', fontSize: 12 } } as const;
