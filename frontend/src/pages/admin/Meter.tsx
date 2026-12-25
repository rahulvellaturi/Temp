import React from 'react';

interface Props {
  label: string;
  value: React.ReactNode;
  percent: number;
  color: string;
  note: string;
}

const Meter: React.FC<Props> = ({ label, value, percent, color, note }) => (
  <div className="space-y-2 text-sm">
    <p className="flex justify-between">{label}<strong>{value}</strong></p>
    <div className="h-2 rounded-full bg-neutral-200">
      <div className={`h-2 rounded-full ${color}`} style={{ width: `${Math.min(100, percent)}%` }} />
    </div>
    <p className="text-neutral-500">{note}</p>
  </div>
);

export default Meter;
