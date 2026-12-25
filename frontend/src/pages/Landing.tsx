import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Car, HeartPulse, Home, PawPrint, Plane, ShieldCheck, Umbrella, Users } from 'lucide-react';
import './Landing.css';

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
    <div className="landing-div hero-night">
      <header className="landing-header landing-bar">
        <span className="landing-span">
          <ShieldCheck className="landing-shield-check" /> AssureMe
        </span>
        <div className="landing-div-2">
          <Link to="/login" className="landing-link">Sign in</Link>
          <Link to="/register" className="landing-link-2 btn-glow">Join</Link>
        </div>
      </header>

      <section className="landing-section">
        <motion.div initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }}>
          <h1 className="landing-h1">
            Insurance you can <span className="shine-text">actually see.</span>
          </h1>
          <p className="landing-p">
            Your cover drawn as an orbit around your life, claims you can follow live, and a price that moves as you do.
          </p>
          <a href="#estimate" className="landing-a btn-glow">
            Price it in 10 seconds
          </a>
        </motion.div>
        <div className="landing-div-3" aria-hidden="true">
          <div className="landing-div-4 hub-ring landing-orbit">
            {PRODUCTS.map((p, i) => (
              <span
                key={p.id}
                className="landing-span-2"
              >
                <p.icon className="landing-p-icon" />
              </span>
            ))}
          </div>
          <motion.div
            animate={{ scale: [1, 1.06, 1] }}
            transition={{ repeat: Infinity, duration: 4 }}
            className="landing-motion-div"
          >
            <ShieldCheck className="landing-shield-check-2" />
          </motion.div>
        </div>
      </section>

      <section id="estimate" className="landing-section-2">
        <motion.div {...reveal} className="landing-motion-div-2">
          <div className="landing-div-5">
            <h2 className="landing-h2">What would it cost?</h2>
            <div className="landing-div-6">
              {PRODUCTS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setProduct(p)}
                  aria-pressed={p.id === product.id}
                  className={`landing-button ${p.id === product.id ? 'landing-button-2' : 'landing-button-3'}`}
                >
                  <p.icon className="landing-p-icon-2" /> {p.name}
                </button>
              ))}
            </div>
            <label className="landing-label">
              Your age: <b className="landing-b">{age}</b>
              <input type="range" min={18} max={75} value={age} onChange={(e) => setAge(Number(e.target.value))} className="landing-input" />
            </label>
            <div className="landing-div-7">
              {['Essential', 'Balanced', 'Complete'].map((name, i) => (
                <button key={name} type="button" onClick={() => setLevel(i)} aria-pressed={level === i} className={`landing-button-4 ${level === i ? 'landing-button-5' : 'landing-button-6'}`}>
                  {name}
                </button>
              ))}
            </div>
          </div>
          <div className="landing-div-8">
            <p className="landing-p-2">{product.name} from about</p>
            <motion.p key={monthly.toFixed(0)} initial={{ scale: 0.85 }} animate={{ scale: 1 }} className="landing-motion-p">
              ${monthly.toFixed(0)}
              <span className="landing-span-3">/mo</span>
            </motion.p>
            <p className="landing-p-3">{product.text}</p>
            <Link to="/register" className="landing-link-3 btn-glow">Get my real quote</Link>
            <p className="landing-p-4">An illustration, not an offer. Final prices need underwriting.</p>
          </div>
        </motion.div>
      </section>

      <section className="landing-section-3">
        <h2 className="landing-h2">A claim, start to finish</h2>
        <ol className="landing-ol">
          {CLAIM_STEPS.map((step, i) => (
            <motion.li key={step} {...reveal} transition={{ delay: i * 0.12 }} className="landing-motion-li">
              <span className="landing-span-4 shine-text">{i + 1}</span>
              <p className="landing-p-5">{step}</p>
            </motion.li>
          ))}
        </ol>
      </section>

      <footer className="landing-footer">
        Demonstration website. <Link to="/terms" className="landing-link-4">Terms</Link> · <Link to="/privacy" className="landing-link-4">Privacy</Link>
      </footer>
    </div>
  );
};

export default Landing;
