import React from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { authSchemas } from '@/lib/validations';
import { ROUTES } from '@/lib/constants';
import { api } from '@/lib/api';
import { attempt } from '@/lib/attempt';
import AutoForm from '@/components/kit/AutoForm';
import AuthLayout from '@/components/layout/AuthLayout';

const ResetPasswordPage: React.FC = () => {
  const navigate = useNavigate();
  const token = useSearchParams()[0].get('token');

  const reset = async ({ password }: { password: string }) => {
    const done = await attempt(
      () => api.post('/auth/reset-password', { token, password }),
      'Password updated. You can sign in now.',
      'Could not reset your password'
    );
    if (done) navigate(ROUTES.LOGIN);
  };

  return (
    <AuthLayout title={token ? 'Reset your password' : 'Invalid reset link'}>
      {token ? (
        <AutoForm
          columns={1}
          fields={[
            { name: 'password', label: 'New password', type: 'password', required: true },
            { name: 'confirmPassword', label: 'Confirm new password', type: 'password', required: true },
          ]}
          schema={authSchemas.resetPassword}
          values={{ token, password: '', confirmPassword: '' }}
          onSubmit={reset}
          submitText="Reset Password"
        />
      ) : (
        <p className="text-center text-neutral-600">
          This link is missing its token. <Link to={ROUTES.FORGOT_PASSWORD} className="text-primary">Request a new one</Link>.
        </p>
      )}
      <p className="mt-4 text-center">
        <Link to={ROUTES.LOGIN} className="text-sm text-primary">Back to Login</Link>
      </p>
    </AuthLayout>
  );
};

export default ResetPasswordPage;
