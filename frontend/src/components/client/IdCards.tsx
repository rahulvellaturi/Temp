import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { ShieldCheck } from 'lucide-react';

interface CardPolicy {
  id: string;
  policyNumber: string;
  type: string;
  status: string;
  description: string;
  deductible: number;
  coverage: number;
  endDate: string;
}

const SKINS: Record<string, string> = {
  AUTO: 'from-indigo-600 to-sky-500',
  HOME: 'from-emerald-600 to-teal-400',
  LIFE: 'from-rose-600 to-orange-400',
  HEALTH: 'from-violet-600 to-fuchsia-500',
};
const money = (v: number) => `$${v.toLocaleString()}`;

/** Digital insurance ID cards; tap one to flip it. */
const IdCards: React.FC<{ policies: CardPolicy[]; holder: string }> = ({ policies, holder }) => {
  const [flipped, setFlipped] = useState<string | null>(null);
  const current = policies.filter((p) => p.status !== 'CANCELLED' && p.status !== 'EXPIRED');
  if (current.length === 0) return null;

  return (
    <section>
      <h3 className="mb-3 text-lg font-semibold text-neutral-900">Your digital ID cards</h3>
      <div className="flex snap-x gap-4 overflow-x-auto pb-3">
        {current.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => setFlipped(flipped === p.id ? null : p.id)}
            className="h-44 w-72 shrink-0 snap-start text-left [perspective:1000px]"
            aria-label={`ID card ${p.policyNumber}`}
          >
            <motion.div
              animate={{ rotateY: flipped === p.id ? 180 : 0 }}
              transition={{ duration: 0.6 }}
              className="relative h-full w-full [transform-style:preserve-3d]"
            >
              <div className={`absolute inset-0 rounded-2xl bg-gradient-to-br p-4 text-white shadow-lg [backface-visibility:hidden] ${SKINS[p.type.split(' ')[0].toUpperCase()] ?? 'from-slate-700 to-slate-500'}`}>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1 font-bold"><ShieldCheck className="h-4 w-4" /> AssureMe</span>
                  <span className="text-xs uppercase tracking-widest">{p.type}</span>
                </div>
                <p className="mt-6 font-mono text-lg tracking-wider">{p.policyNumber}</p>
                <p className="mt-3 text-sm font-semibold">{holder}</p>
                <p className="text-xs text-white/80">Valid to {new Date(p.endDate).toLocaleDateString()}</p>
              </div>
              <div className="absolute inset-0 rounded-2xl bg-slate-900 p-4 text-white shadow-lg [backface-visibility:hidden] [transform:rotateY(180deg)]">
                <p className="text-sm font-semibold">{p.description}</p>
                <p className="mt-4 text-xs text-white/60">Coverage limit</p>
                <p className="font-bold">{money(p.coverage)}</p>
                <p className="mt-2 text-xs text-white/60">Deductible</p>
                <p className="font-bold">{money(p.deductible)}</p>
              </div>
            </motion.div>
          </button>
        ))}
      </div>
    </section>
  );
};

export default IdCards;
