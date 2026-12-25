import React from 'react';
import Bar from '@/components/kit/Bar';
import './PasswordStrength.css';

const RULES = [/.{8,}/, /[A-Z]/, /[a-z]/, /\d/, /[^A-Za-z0-9]/];

const PasswordStrength: React.FC<{ password?: string }> = ({ password }) => {
  if (!password) return null;
  const score = RULES.filter((rule) => rule.test(password)).length;
  const [text, color] = score <= 1 ? ['Weak', 'password-strength'] : score <= 3 ? ['Medium', 'password-strength-2'] : ['Strong', 'password-strength-3'];
  return (
    <div className="password-strength-div">
      Password strength: <strong>{text}</strong>
      <div className="password-strength-div-2">
        <Bar percent={(score / RULES.length) * 100} className="password-strength-bar" fill={color} radius={4} />
      </div>
    </div>
  );
};

export default PasswordStrength;
