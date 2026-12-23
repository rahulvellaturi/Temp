import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '@/hooks/useAppDispatch';
import { loginUser, clearError } from '@/store/slices/authSlice';
import { authSchemas } from '@/lib/validations';
import { ROUTES } from '@/lib/constants';
import AutoForm, { Field } from '@/components/kit/AutoForm';
import DemoAccounts from './DemoAccounts';

const showDemoAccounts = process.env.REACT_APP_ENABLE_DEBUG === 'true' || process.env.NODE_ENV === 'development';

const LoginPage: React.FC = () => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { error, mfaRequired, isAuthenticated, user } = useAppSelector((state) => state.auth);
  const [demo, setDemo] = useState({ email: '', password: '' });

  useEffect(() => {
    dispatch(clearError());
  }, [dispatch]);

  useEffect(() => {
    if (isAuthenticated) navigate(!user || user.role === 'CLIENT' ? ROUTES.CLIENT.ROOT : ROUTES.ADMIN.ROOT);
  }, [isAuthenticated, user, navigate]);

  const fields: Field[] = [
    { name: 'email', label: 'Email address', type: 'email', autoComplete: 'email', placeholder: 'Enter your email', required: true },
    { name: 'password', label: 'Password', type: 'password', autoComplete: 'current-password', placeholder: 'Enter your password', required: true },
    { name: 'mfaToken', label: 'MFA code', hint: 'The 6-digit code from your authenticator app', autoComplete: 'one-time-code', show: () => Boolean(mfaRequired) },
    { name: 'rememberMe', label: 'Remember me', type: 'checkbox' },
  ];

  return (
    <div className="lux-auth">
      <aside className="lux-auth-art">
        <p className="lux-brand">AssureMe</p>
        <h2>See your protection,<br />not your paperwork.</h2>
        <ul>
          <li>🪐 Your cover, drawn as an orbit around your life</li>
          <li>🔮 Try a "what if" before it ever happens</li>
          <li>⚡ File and follow claims in one place</li>
        </ul>
      </aside>
      <div className="lux-auth-main">
        <div className="w-full max-w-md space-y-6">
          <div className="text-center">
            <h1 className="text-3xl font-bold text-primary">AssureMe</h1>
            <h2 className="mt-4 text-2xl font-bold">Sign in to your account</h2>
            <p className="mt-2 text-sm text-neutral-600">
              Or <Link to={ROUTES.REGISTER} className="font-medium text-primary">create a new account</Link>
            </p>
          </div>
          {error && <div role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-700">{error}</div>}
          <AutoForm
            key={demo.email}
            columns={1}
            fields={fields}
            schema={authSchemas.login}
            values={{ ...demo, mfaToken: '', rememberMe: false }}
            onSubmit={(data) => dispatch(loginUser(data))}
            submitText="Sign in"
          />
          <p className="text-center">
            <Link to={ROUTES.FORGOT_PASSWORD} className="text-sm text-primary">Forgot your password?</Link>
          </p>
          {showDemoAccounts && <DemoAccounts onPick={setDemo} />}
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
