import React from 'react';
import Card from '@/components/common/Card';

const AuthLayout: React.FC<{ title: string; intro?: React.ReactNode; children: React.ReactNode }> = ({
  title,
  intro,
  children,
}) => (
  <div className="flex min-h-screen items-center justify-center bg-neutral-50 px-4 py-10">
    <div className="w-full max-w-lg space-y-6">
      <div className="text-center">
        <h1 className="text-3xl font-bold text-primary">AssureMe</h1>
        <h2 className="mt-4 text-2xl font-bold text-neutral-900">{title}</h2>
        {intro && <p className="mt-2 text-sm text-neutral-600">{intro}</p>}
      </div>
      <Card>{children}</Card>
    </div>
  </div>
);

export default AuthLayout;
