import React from 'react';
import Bar from '@/components/kit/Bar';

const RULES = [/.{8,}/, /[A-Z]/, /[a-z]/, /\d/, /[^A-Za-z0-9]/];

const PasswordStrength: React.FC<{ password?: string }> = ({ password }) => {
  if (!password) return null;
  const score = RULES.filter((rule) => rule.test(password)).length;
  const [text, color] = score <= 1 ? ['Weak', 'fill-red-500'] : score <= 3 ? ['Medium', 'fill-yellow-500'] : ['Strong', 'fill-green-500'];
  return (
    <div className="text-xs">
      Password strength: <strong>{text}</strong>
      <div className="mt-1 h-2 rounded-full bg-neutral-200">
        <Bar percent={(score / RULES.length) * 100} className="h-2 w-full" fill={color} radius={4} />
      </div>
    </div>
  );
};

export default PasswordStrength;
