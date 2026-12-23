import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Car, HeartPulse, Home, PawPrint, Plane, ShieldCheck, Umbrella, Users } from 'lucide-react';

const PRODUCTS = [
  { id: 'auto', name: 'Auto', icon: Car, base: 1680, text: 'Liability, collision, roadside help day and night.' },
  { id: 'home', name: 'Home', icon: Home, base: 1950, text: 'Dwelling, belongings and somewhere to stay after a loss.' },
  { id: 'life', name: 'Term life', icon: Users, base: 420, text: 'Twenty years of certainty for the people you love.' },
  { id: 'health', name: 'Health', icon: HeartPulse, base: 5400, text: 'PPO plans with clear copays and an out-of-pocket cap.' },
  { id: 'pet', name: 'Pet', icon: PawPrint, base: 540, text: 'Accidents and illness, 80% reimbursed.' },
  { id: 'travel', name: 'Travel', icon: Plane, base: 265, text: 'Every trip for a year, medical and cancellation.' },
  { id: 'umbrella', name: 'Umbrella', icon: Umbrella, base: 380, text: 'An extra $1M of liability over your other policies.' },
];

const CLAIM_STEPS = ['Tell us what happened', 'An adjuster reviews it', 'You see the decision', 'Money is on its way'];

const reveal = {
  initial: { opacity: 0, y: 30 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-60px' },
};

const Landing: React.FC = () => {
  const [product, setProduct] = useState(PRODUCTS[0]);
  const [age, setAge] = useState(34);
  const [level, setLevel] = useState(1);

  // Illustrative only: a transparent formula, not a rating engine
  const ageFactor = 1 + Math.max(0, age - 35) * (product.id === 'life' || product.id === 'health' ? 0.035 : 0.004);
  const youngDriver = product.id === 'auto' && age < 25 ? 1.45 : 1;
  const monthly = (product.base * [0.8, 1, 1.3][level] * ageFactor * youngDriver) / 12;

  return (
    <div className="hero-night min-h-screen overflow-x-hidden text-white">
      <header className="landing-bar mx-auto flex max-w-6xl items-center justify-between px-5 py-5">
        <span className="flex items-center gap-2 font-heading text-xl font-bold">
          <ShieldCheck className="h-6 w-6 text-emerald-300" /> AssureMe
        </span>
        <div className="flex items-center gap-3 text-sm">
          <Link to="/login" className="px-3 py-2">Sign in</Link>
          <Link to="/register" className="btn-glow rounded-full px-4 py-2 font-semibold">Join</Link>
        </div>
      </header>

      <section className="mx-auto grid max-w-6xl items-center gap-10 px-5 py-10 lg:grid-cols-2 lg:py-20">
        <motion.div initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }}>
          <h1 className="text-4xl font-bold leading-tight text-white sm:text-6xl">
            Insurance you can <span className="shine-text">actually see.</span>
          </h1>
          <p className="mt-5 max-w-md text-lg text-white/70">
            Your cover drawn as an orbit around your life, claims you can follow live, and a price that moves as you do.
          </p>
          <a href="#estimate" className="btn-glow mt-8 inline-block rounded-full px-6 py-3 font-semibold">
            Price it in 10 seconds
          </a>
        </motion.div>
        <div className="relative mx-auto aspect-square w-full max-w-md" aria-hidden="true">
          <div className="hub-ring landing-orbit absolute inset-6 rounded-full border border-dashed border-white/25">
            {PRODUCTS.map((p, i) => (
              <span
                key={p.id}
                className="absolute rounded-2xl bg-white/15 p-3 backdrop-blur"
                style={{
                  left: `calc(${50 + 50 * Math.cos((i / PRODUCTS.length) * 2 * Math.PI)}% - 24px)`,
                  top: `calc(${50 + 50 * Math.sin((i / PRODUCTS.length) * 2 * Math.PI)}% - 24px)`,
                }}
              >
                <p.icon className="h-6 w-6" />
              </span>
            ))}
          </div>
          <motion.div
            animate={{ scale: [1, 1.06, 1] }}
            transition={{ repeat: Infinity, duration: 4 }}
            className="absolute inset-[32%] flex items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-emerald-400"
          >
            <ShieldCheck className="h-14 w-14" />
          </motion.div>
        </div>
      </section>

      <section id="estimate" className="mx-auto max-w-6xl px-5 py-10">
        <motion.div {...reveal} className="grid gap-8 rounded-3xl border border-white/10 bg-white/5 p-6 backdrop-blur sm:p-10 lg:grid-cols-5">
          <div className="lg:col-span-3">
            <h2 className="text-2xl font-bold text-white">What would it cost?</h2>
            <div className="mt-5 flex flex-wrap gap-2">
              {PRODUCTS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setProduct(p)}
                  aria-pressed={p.id === product.id}
                  className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm ${p.id === product.id ? 'bg-white font-semibold text-slate-900' : 'bg-white/10'}`}
                >
                  <p.icon className="h-4 w-4" /> {p.name}
                </button>
              ))}
            </div>
            <label className="mt-6 block text-sm text-white/70">
              Your age: <b className="text-white">{age}</b>
              <input type="range" min={18} max={75} value={age} onChange={(e) => setAge(Number(e.target.value))} className="mt-2 w-full accent-emerald-400" />
            </label>
            <div className="mt-4 grid grid-cols-3 gap-2 text-sm">
              {['Essential', 'Balanced', 'Complete'].map((name, i) => (
                <button key={name} type="button" onClick={() => setLevel(i)} aria-pressed={level === i} className={`rounded-xl border py-3 ${level === i ? 'border-emerald-300 bg-emerald-400/20' : 'border-white/15'}`}>
                  {name}
                </button>
              ))}
            </div>
          </div>
          <div className="flex flex-col justify-center rounded-2xl bg-slate-950/50 p-6 text-center lg:col-span-2">
            <p className="text-sm text-white/60">{product.name} from about</p>
            <motion.p key={monthly.toFixed(0)} initial={{ scale: 0.85 }} animate={{ scale: 1 }} className="my-2 text-5xl font-bold">
              ${monthly.toFixed(0)}
              <span className="text-lg font-normal text-white/60">/mo</span>
            </motion.p>
            <p className="text-sm text-white/70">{product.text}</p>
            <Link to="/register" className="btn-glow mt-5 rounded-full px-5 py-3 font-semibold">Get my real quote</Link>
            <p className="mt-3 text-xs text-white/40">An illustration, not an offer. Final prices need underwriting.</p>
          </div>
        </motion.div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-12">
        <h2 className="text-2xl font-bold text-white">A claim, start to finish</h2>
        <ol className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {CLAIM_STEPS.map((step, i) => (
            <motion.li key={step} {...reveal} transition={{ delay: i * 0.12 }} className="rounded-2xl border border-white/10 bg-white/5 p-5">
              <span className="shine-text text-4xl font-bold">{i + 1}</span>
              <p className="mt-2 font-semibold">{step}</p>
            </motion.li>
          ))}
        </ol>
      </section>

      <footer className="border-t border-white/10 px-5 py-8 text-center text-sm text-white/50">
        Demonstration website. <Link to="/terms" className="underline">Terms</Link> · <Link to="/privacy" className="underline">Privacy</Link>
      </footer>
    </div>
  );
};

export default Landing;
