import { Link } from 'react-router-dom';
import type { Field } from '@/components/kit/AutoForm';
import { US_STATES } from '@/lib/format';
import './fields.css';

export const registerFields: Field[] = [
  { name: 'firstName', label: 'First name', required: true },
  { name: 'lastName', label: 'Last name', required: true },
  { name: 'email', label: 'Email address', type: 'email', required: true, wide: true },
  { name: 'phone', label: 'Phone number', type: 'tel', placeholder: '(555) 123-4567' },
  { name: 'dateOfBirth', label: 'Date of birth', type: 'date' },
  { name: 'address', label: 'Street address', wide: true },
  { name: 'city', label: 'City' },
  { name: 'state', label: 'State', type: 'select', options: US_STATES, placeholder: 'Select state' },
  { name: 'zipCode', label: 'ZIP code', placeholder: '12345' },
  { name: 'password', label: 'Password', type: 'password', required: true, wide: true, hint: 'At least 8 characters with uppercase, lowercase, number and special character' },
  { name: 'confirmPassword', label: 'Confirm password', type: 'password', required: true, wide: true },
  {
    name: 'acceptTerms',
    type: 'checkbox',
    wide: true,
    label: (
      <>
        I agree to the <Link to="/terms" target="_blank" className="fields-link">Terms of Service</Link> and{' '}
        <Link to="/privacy" target="_blank" className="fields-link">Privacy Policy</Link> *
      </>
    ),
  },
  { name: 'acceptMarketing', type: 'checkbox', wide: true, label: 'Send me news about AssureMe products and services' },
];
