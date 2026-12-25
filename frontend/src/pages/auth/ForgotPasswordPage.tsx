import React from 'react';
import { Link } from 'react-router-dom';
import { authSchemas } from '@/lib/validations';
import { ROUTES } from '@/lib/constants';
import { api } from '@/lib/api';
import { attempt } from '@/lib/attempt';
import AutoForm from '@/components/kit/AutoForm';
import AuthLayout from '@/components/layout/AuthLayout';
import './ForgotPasswordPage.css';

const ForgotPasswordPage: React.FC = () => (
  <AuthLayout title="Forgot your password?" intro="Enter your email address and we'll send you a reset link.">
    <AutoForm
      columns={1}
      fields={[{ name: 'email', label: 'Email address', type: 'email', required: true }]}
      schema={authSchemas.forgotPassword}
      values={{ email: '' }}
      onSubmit={({ email }) =>
        attempt(() => api.post('/auth/forgot-password', { email }), 'Reset link sent. Check your email.', 'Could not send the link')
      }
      submitText="Send Reset Link"
    />
    <p className="forgot-password-page-p">
      <Link to={ROUTES.LOGIN} className="forgot-password-page-link">Back to Login</Link>
    </p>
  </AuthLayout>
);

export default ForgotPasswordPage;
