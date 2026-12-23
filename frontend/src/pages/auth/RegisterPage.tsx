import React, { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '@/hooks/useAppDispatch';
import { registerUser, clearError } from '@/store/slices/authSlice';
import { authSchemas } from '@/lib/validations';
import { ROUTES, USER_ROLES } from '@/lib/constants';
import AutoForm from '@/components/kit/AutoForm';
import AuthLayout from '@/components/layout/AuthLayout';
import PasswordStrength from './PasswordStrength';
import { registerFields } from './fields';

const RegisterPage: React.FC = () => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { error, isAuthenticated } = useAppSelector((state) => state.auth);

  useEffect(() => {
    dispatch(clearError());
  }, [dispatch]);

  useEffect(() => {
    if (isAuthenticated) navigate(ROUTES.CLIENT.ROOT);
  }, [isAuthenticated, navigate]);

  return (
    <AuthLayout
      title="Create your account"
      intro={<>Already have an account? <Link to={ROUTES.LOGIN} className="font-medium text-primary">Sign in here</Link></>}
    >
      {error && <div role="alert" className="mb-4 rounded-md bg-red-50 p-3 text-sm text-red-700">{error}</div>}
      <AutoForm
        fields={registerFields}
        schema={authSchemas.register}
        values={{ role: USER_ROLES.CLIENT, state: '' }}
        onSubmit={(data) => dispatch(registerUser(data))}
        submitText="Create Account"
        extra={(values) => <PasswordStrength password={values.password} />}
      />
    </AuthLayout>
  );
};

export default RegisterPage;
