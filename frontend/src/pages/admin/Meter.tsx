import React from 'react';
import './Meter.css';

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
    <div className="meter-div">
      <svg viewBox="0 0 72 72" className="meter-svg" role="img" aria-label={`${label}: ${share}%`}>
        <circle cx="36" cy="36" r={RADIUS} fill="none" strokeWidth="8" className="meter-circle" />
        <circle cx="36" cy="36" r={RADIUS} fill="none" strokeWidth="8" strokeLinecap="round" className={`${color} meter-circle-2`}
          strokeDasharray={`${(share / 100) * LENGTH} ${LENGTH}`} transform="rotate(-90 36 36)" />
        <text x="36" y="41" textAnchor="middle" className="meter-text">{share}%</text>
      </svg>
      <div className="meter-div-2">
        <p className="meter-p">{label}</p>
        <p className="meter-p-2">{value}</p>
        <p className="meter-p-3">{note}</p>
      </div>
    </div>
  );
};

export default Meter;
