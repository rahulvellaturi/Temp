import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Car, Home, HeartPulse, Sprout, ShieldCheck } from 'lucide-react';
import Bar from '@/components/kit/Bar';
import './ProtectionHub.css';

interface HubPolicy {
  type: string;
  status: string;
  policyNumber: string;
  coverage: number;
  deductible?: number;
}

const AREAS = [
  { key: 'AUTO', label: 'Auto', Icon: Car, spot: 'hub-top' },
  { key: 'HOME', label: 'Home', Icon: Home, spot: 'hub-right' },
  { key: 'HEALTH', label: 'Health', Icon: HeartPulse, spot: 'hub-bottom' },
  { key: 'LIFE', label: 'Life', Icon: Sprout, spot: 'hub-left' },
];

// Illustrative round numbers, not quotes
const SCENARIOS = [
  { area: 'AUTO', title: '🚗 Fender bender', cost: 4200 },
  { area: 'HOME', title: '🚿 Burst pipe', cost: 11500 },
  { area: 'HEALTH', title: '🚑 ER visit', cost: 3300 },
  { area: 'HOME', title: '🔥 Kitchen fire', cost: 28000 },
];

const money = (n: number) => '$' + Math.round(n).toLocaleString('en-US');

const ProtectionHub: React.FC<{ policies: HubPolicy[] }> = ({ policies }) => {
  const [area, setArea] = useState('AUTO');
  const [scenario, setScenario] = useState(SCENARIOS[0]);

  const policyFor = (key: string) =>
    policies.find((p) => p.type.toUpperCase().includes(key) && p.status.toUpperCase() === 'ACTIVE');
  const covered = AREAS.filter((a) => policyFor(a.key)).length;
  const selected = policyFor(area);

  const match = policyFor(scenario.area);
  const insurer = match
    ? Math.min(Math.max(scenario.cost - (match.deductible ?? 0), 0), match.coverage || scenario.cost)
    : 0;
  const you = scenario.cost - insurer;

  return (
    <div className="protection-hub-div">
      <section className="protection-hub-section hub-night">
        <h2 className="protection-hub-h2">Your protection orbit</h2>
        <p className="protection-hub-p">{covered} of 4 parts of your life are shielded. Tap one.</p>

        <div className="protection-hub-div-2">
          <div className="protection-hub-div-3 hub-ring" />
          <div className="protection-hub-div-4">
            <ShieldCheck className="protection-hub-shield-check" />
            <span className="protection-hub-span">{covered * 25}%</span>
          </div>
          {AREAS.map(({ key, label, Icon, spot }) => (
            <button
              key={key}
              type="button"
              onClick={() => setArea(key)}
              aria-pressed={area === key}
              className={`${spot} protection-hub-button ${
                policyFor(key)
                  ? 'protection-hub-button-2'
                  : 'protection-hub-button-3'
              } ${area === key ? 'protection-hub-button-4' : ''}`}
            >
              <Icon className="protection-hub-icon" />
              {label}
            </button>
          ))}
        </div>

        <p className="protection-hub-p-2" aria-live="polite">
          {selected
            ? `${selected.policyNumber} shields you up to ${money(selected.coverage)}.`
            : `No active ${area.toLowerCase()} cover yet. That side of your orbit is open.`}
        </p>
      </section>

      <section className="protection-hub-section-2">
        <h2 className="protection-hub-h2-2">What if it happened today?</h2>
        <p className="protection-hub-p-3">Pick a moment and see who pays.</p>

        <div className="protection-hub-div-5">
          {SCENARIOS.map((s) => (
            <button
              key={s.title}
              type="button"
              onClick={() => setScenario(s)}
              aria-pressed={s === scenario}
              className={`protection-hub-button-5 ${
                s === scenario ? 'protection-hub-button-6' : 'protection-hub-button-7'
              }`}
            >
              {s.title}
              <span className="protection-hub-span-2">{money(s.cost)}</span>
            </button>
          ))}
        </div>

        <div className="protection-hub-div-6">
          <Bar percent={(insurer / scenario.cost) * 100} className="protection-hub-bar" fill="protection-hub-bar-2" />
        </div>
        <div className="protection-hub-div-7" aria-live="polite">
          <div>
            <p className="protection-hub-p-4">AssureMe covers</p>
            <p className="protection-hub-p-5">{money(insurer)}</p>
          </div>
          <div className="protection-hub-div-8">
            <p className="protection-hub-p-4">You pay</p>
            <p className="protection-hub-p-6">{money(you)}</p>
          </div>
        </div>

        <Link to={match ? '/client/claims' : '/client/policies'} className="protection-hub-link btn-glow">
          {match ? 'This happened? File a claim' : 'Review your policies'}
        </Link>
        <p className="protection-hub-p-7">Illustrative estimate, not a quote. Policy terms decide real payouts.</p>
      </section>
    </div>
  );
};

export default ProtectionHub;
