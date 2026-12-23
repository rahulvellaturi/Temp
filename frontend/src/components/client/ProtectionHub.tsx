import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Car, Home, HeartPulse, Sprout, ShieldCheck } from 'lucide-react';

interface HubPolicy {
  type: string;
  status: string;
  policyNumber: string;
  coverage: number;
  deductible?: number;
}

const AREAS = [
  { key: 'AUTO', label: 'Auto', Icon: Car, x: 50, y: 10 },
  { key: 'HOME', label: 'Home', Icon: Home, x: 90, y: 50 },
  { key: 'HEALTH', label: 'Health', Icon: HeartPulse, x: 50, y: 90 },
  { key: 'LIFE', label: 'Life', Icon: Sprout, x: 10, y: 50 },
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
    <div className="grid gap-6 lg:grid-cols-2">
      <section className="hub-night rounded-3xl p-6 text-white">
        <h2 className="text-xl font-semibold">Your protection orbit</h2>
        <p className="text-sm text-indigo-200">{covered} of 4 parts of your life are shielded. Tap one.</p>

        <div className="relative mx-auto my-4 aspect-square w-full max-w-xs">
          <div className="hub-ring absolute inset-[10%] rounded-full border border-dashed border-indigo-300/40" />
          <div className="absolute inset-[30%] flex flex-col items-center justify-center rounded-full bg-white/10 backdrop-blur">
            <ShieldCheck className="h-6 w-6 text-emerald-300" />
            <span className="text-3xl font-bold">{covered * 25}%</span>
          </div>
          {AREAS.map(({ key, label, Icon, x, y }) => (
            <button
              key={key}
              type="button"
              onClick={() => setArea(key)}
              aria-pressed={area === key}
              style={{ left: `${x}%`, top: `${y}%` }}
              className={`absolute flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-full text-xs transition hover:scale-110 ${
                policyFor(key)
                  ? 'bg-gradient-to-br from-emerald-400 to-cyan-500 text-slate-900 shadow-lg shadow-emerald-400/50'
                  : 'border border-dashed border-slate-400 bg-slate-800 text-slate-300'
              } ${area === key ? 'ring-4 ring-white/70' : ''}`}
            >
              <Icon className="h-5 w-5" />
              {label}
            </button>
          ))}
        </div>

        <p className="text-center text-sm" aria-live="polite">
          {selected
            ? `${selected.policyNumber} shields you up to ${money(selected.coverage)}.`
            : `No active ${area.toLowerCase()} cover yet. That side of your orbit is open.`}
        </p>
      </section>

      <section className="rounded-3xl border border-neutral-200 bg-white p-6 shadow-sm">
        <h2 className="text-xl font-semibold text-neutral-900">What if it happened today?</h2>
        <p className="text-sm text-neutral-500">Pick a moment and see who pays.</p>

        <div className="my-4 grid grid-cols-2 gap-2">
          {SCENARIOS.map((s) => (
            <button
              key={s.title}
              type="button"
              onClick={() => setScenario(s)}
              aria-pressed={s === scenario}
              className={`rounded-xl border p-3 text-left text-sm transition hover:-translate-y-0.5 ${
                s === scenario ? 'border-indigo-500 bg-indigo-50 font-semibold' : 'border-neutral-200'
              }`}
            >
              {s.title}
              <span className="block text-neutral-500">{money(s.cost)}</span>
            </button>
          ))}
        </div>

        <div className="flex h-4 overflow-hidden rounded-full bg-rose-400">
          <div
            className="bg-emerald-500 transition-all duration-700"
            style={{ width: `${(insurer / scenario.cost) * 100}%` }}
          />
        </div>
        <div className="mt-3 flex justify-between" aria-live="polite">
          <div>
            <p className="text-xs text-neutral-500">AssureMe covers</p>
            <p className="text-2xl font-bold text-emerald-600">{money(insurer)}</p>
          </div>
          <div className="text-right">
            <p className="text-xs text-neutral-500">You pay</p>
            <p className="text-2xl font-bold text-rose-500">{money(you)}</p>
          </div>
        </div>

        <Link to={match ? '/client/claims' : '/client/policies'} className="btn-glow mt-4 block rounded-xl py-2 text-center font-semibold text-white">
          {match ? 'This happened? File a claim' : 'Review your policies'}
        </Link>
        <p className="mt-2 text-xs text-neutral-400">Illustrative estimate, not a quote. Policy terms decide real payouts.</p>
      </section>
    </div>
  );
};

export default ProtectionHub;
