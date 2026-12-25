import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '@/hooks/useAppDispatch';
import { loginUser, clearError } from '@/store/slices/authSlice';
import { authSchemas } from '@/lib/validations';
import { ROUTES } from '@/lib/constants';
import AutoForm, { Field } from '@/components/kit/AutoForm';
import DemoAccounts from './DemoAccounts';
import './LoginPage.css';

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
    <div className="login-page-div">
      <aside className="login-page-aside hero-night">
        <p className="login-page-p">AssureMe</p>
        <h2 className="login-page-h2">See your protection,<br />not your paperwork.</h2>
        <ul className="login-page-ul">
          <li>🪐 Your cover, drawn as an orbit around your life</li>
          <li>🔮 Try a "what if" before it ever happens</li>
          <li>⚡ File and follow claims in one place</li>
        </ul>
      </aside>
      <div className="login-page-div-2">
        <div className="login-page-div-3">
          <div className="login-page-div-4">
            <h1 className="login-page-h1">AssureMe</h1>
            <h2 className="login-page-h2-2">Sign in to your account</h2>
            <p className="login-page-p-2">
              Or <Link to={ROUTES.REGISTER} className="login-page-link">create a new account</Link>
            </p>
          </div>
          {error && <div role="alert" className="login-page-div-5">{error}</div>}
          <AutoForm
            key={demo.email}
            columns={1}
            fields={fields}
            schema={authSchemas.login}
            values={{ ...demo, mfaToken: '', rememberMe: false }}
            onSubmit={(data) => dispatch(loginUser(data))}
            submitText="Sign in"
          />
          <p className="login-page-div-4">
            <Link to={ROUTES.FORGOT_PASSWORD} className="login-page-link-2">Forgot your password?</Link>
          </p>
          {showDemoAccounts && <DemoAccounts onPick={setDemo} />}
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
