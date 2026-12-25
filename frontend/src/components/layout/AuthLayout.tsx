import React from 'react';
import Card from '@/components/common/Card';
import './AuthLayout.css';

const AuthLayout: React.FC<{ title: string; intro?: React.ReactNode; children: React.ReactNode }> = ({
  title,
  intro,
  children,
}) => (
  <div className="auth-layout-div">
    <div className="auth-layout-div-2">
      <div className="auth-layout-div-3">
        <h1 className="auth-layout-h1">AssureMe</h1>
        <h2 className="auth-layout-h2">{title}</h2>
        {intro && <p className="auth-layout-p">{intro}</p>}
      </div>
      <Card>{children}</Card>
    </div>
  </div>
);

export default AuthLayout;
