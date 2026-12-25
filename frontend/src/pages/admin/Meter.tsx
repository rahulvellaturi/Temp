import React from 'react';

interface Props {
  label: string;
  value: React.ReactNode;
  percent: number;
  color: string;
  note: string;
}

const RADIUS = 30;
const LENGTH = 2 * Math.PI * RADIUS;

/** A ring gauge: the share at a glance, the figures beside it. */
const Meter: React.FC<Props> = ({ label, value, percent, color, note }) => {
  const share = Math.round(Math.max(0, Math.min(100, percent || 0)));
  return (
    <div className="flex items-center gap-3 text-sm">
      <svg viewBox="0 0 72 72" className="h-14 w-14 shrink-0" role="img" aria-label={`${label}: ${share}%`}>
        <circle cx="36" cy="36" r={RADIUS} fill="none" strokeWidth="8" className="stroke-neutral-100" />
        <circle cx="36" cy="36" r={RADIUS} fill="none" strokeWidth="8" strokeLinecap="round" className={`${color} transition-all duration-700`}
          strokeDasharray={`${(share / 100) * LENGTH} ${LENGTH}`} transform="rotate(-90 36 36)" />
        <text x="36" y="41" textAnchor="middle" className="fill-neutral-900 text-sm font-bold">{share}%</text>
      </svg>
      <div className="min-w-0">
        <p className="text-neutral-600">{label}</p>
        <p className="text-lg font-bold leading-6 text-neutral-900">{value}</p>
        <p className="text-xs text-neutral-500">{note}</p>
      </div>
    </div>
  );
};

export default Meter;
