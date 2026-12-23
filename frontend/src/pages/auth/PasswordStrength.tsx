import React from 'react';

const RULES = [/.{8,}/, /[A-Z]/, /[a-z]/, /\d/, /[^A-Za-z0-9]/];

const PasswordStrength: React.FC<{ password?: string }> = ({ password }) => {
  if (!password) return null;
  const score = RULES.filter((rule) => rule.test(password)).length;
  const [text, color] = score <= 1 ? ['Weak', 'bg-red-500'] : score <= 3 ? ['Medium', 'bg-yellow-500'] : ['Strong', 'bg-green-500'];
  return (
    <div className="text-xs">
      Password strength: <strong>{text}</strong>
      <div className="mt-1 h-2 rounded-full bg-neutral-200">
        <div className={`h-2 rounded-full ${color}`} style={{ width: `${(score / RULES.length) * 100}%` }} />
      </div>
    </div>
  );
};

export default PasswordStrength;
