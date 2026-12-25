import React from 'react';
import Card from '@/components/common/Card';
import './charts.css';

/** Shared chrome so every chart reads the same way. */
export const ChartCard: React.FC<{ title: string; aside?: React.ReactNode; children: React.ReactNode }> = ({ title, aside, children }) => (
  <Card className="charts-card">
    <div className="charts-div">
      <h3 className="charts-h3">{title}</h3>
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
    <div className="charts-div-2">
      <p className="charts-p">{title(label ?? payload[0].payload.name)}</p>
      <p className="charts-p-2">{value(payload[0].value)}</p>
    </div>
  ) : null;

export const axis = { axisLine: false, tickLine: false, tick: { fill: '#64748b', fontSize: 12 } } as const;
