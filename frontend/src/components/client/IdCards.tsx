import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { ShieldCheck } from 'lucide-react';
import './IdCards.css';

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
  AUTO: 'id-cards-skins',
  HOME: 'id-cards-skins-2',
  LIFE: 'id-cards-skins-3',
  HEALTH: 'id-cards-skins-4',
};
const money = (v: number) => `$${v.toLocaleString()}`;

/** Digital insurance ID cards; tap one to flip it. */
const IdCards: React.FC<{ policies: CardPolicy[]; holder: string }> = ({ policies, holder }) => {
  const [flipped, setFlipped] = useState<string | null>(null);
  const current = policies.filter((p) => p.status !== 'CANCELLED' && p.status !== 'EXPIRED');
  if (current.length === 0) return null;

  return (
    <section>
      <h3 className="id-cards-h3">Your digital ID cards</h3>
      <div className="id-cards-div">
        {current.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => setFlipped(flipped === p.id ? null : p.id)}
            className="id-cards-button"
            aria-label={`ID card ${p.policyNumber}`}
          >
            <motion.div
              animate={{ rotateY: flipped === p.id ? 180 : 0 }}
              transition={{ duration: 0.6 }}
              className="id-cards-motion-div"
            >
              <div className={`id-cards-div-2 ${SKINS[p.type.split(' ')[0].toUpperCase()] ?? 'id-cards-div-3'}`}>
                <div className="id-cards-div-4">
                  <span className="id-cards-span"><ShieldCheck className="id-cards-shield-check" /> AssureMe</span>
                  <span className="id-cards-span-2">{p.type}</span>
                </div>
                <p className="id-cards-p">{p.policyNumber}</p>
                <p className="id-cards-p-2">{holder}</p>
                <p className="id-cards-p-3">Valid to {new Date(p.endDate).toLocaleDateString()}</p>
              </div>
              <div className="id-cards-div-5">
                <p className="id-cards-p-4">{p.description}</p>
                <p className="id-cards-p-5">Coverage limit</p>
                <p className="id-cards-p-6">{money(p.coverage)}</p>
                <p className="id-cards-p-7">Deductible</p>
                <p className="id-cards-p-6">{money(p.deductible)}</p>
              </div>
            </motion.div>
          </button>
        ))}
      </div>
    </section>
  );
};

export default IdCards;
