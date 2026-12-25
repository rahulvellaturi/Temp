import { z } from 'zod';

// Common validation patterns
// Digits with the usual separators, 7 to 20 characters.
const phoneRegex = /^\+?[0-9 ().-]{7,20}$/;
const zipCodeRegex = /^\d{5}(-\d{4})?$/;
// Any character that is not a letter or digit counts as special
const strongPasswordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9])/;

// Auth Schemas
export const authSchemas = {
  login: z.object({
    mfaToken: z.string().optional(),
    email: z.string().email('Please enter a valid email address'),
    password: z.string().min(1, 'Password is required'),
    rememberMe: z.boolean().optional(),
  }),

  register: z.object({
    email: z.string().email('Please enter a valid email address'),
    password: z.string()
      .min(8, 'Password must be at least 8 characters')
      .regex(strongPasswordRegex, 'Password must contain uppercase, lowercase, number, and special character'),
    confirmPassword: z.string(),
    firstName: z.string().min(1, 'First name is required'),
    lastName: z.string().min(1, 'Last name is required'),
    phone: z.string().regex(phoneRegex, 'Please enter a valid phone number').optional().or(z.literal('')),
    dateOfBirth: z.string().optional(),
    address: z.string().optional(),
    city: z.string().optional(),
    state: z.string().optional(),
    zipCode: z.string().regex(zipCodeRegex, 'Please enter a valid ZIP code').optional().or(z.literal('')),
    role: z.enum(['CLIENT', 'AGENT', 'ADMIN']).default('CLIENT'),
    acceptTerms: z.boolean().refine((val) => val === true, 'You must accept the terms and conditions'),
    acceptMarketing: z.boolean().optional(),
  }).refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  }),

  changePassword: z.object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: z.string()
      .min(8, 'Password must be at least 8 characters')
      .regex(strongPasswordRegex, 'Password must contain uppercase, lowercase, number, and special character'),
    confirmPassword: z.string(),
  }).refine((data) => data.newPassword === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  }),

  forgotPassword: z.object({
    email: z.string().email('Please enter a valid email address'),
  }),

  resetPassword: z.object({
    token: z.string().min(1, 'Reset token is required'),
    password: z.string()
      .min(8, 'Password must be at least 8 characters')
      .regex(strongPasswordRegex, 'Password must contain uppercase, lowercase, number, and special character'),
    confirmPassword: z.string(),
  }).refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  }),

  mfaSetup: z.object({
    code: z.string().length(6, 'Verification code must be 6 digits'),
  }),
};

// User Profile Schemas
export const userSchemas = {
  updateProfile: z.object({
    firstName: z.string().min(1, 'First name is required'),
    lastName: z.string().min(1, 'Last name is required'),
    email: z.string().email('Please enter a valid email address'),
    phone: z.string().regex(phoneRegex, 'Please enter a valid phone number').optional().or(z.literal('')),
    dateOfBirth: z.string().optional(),
    address: z.string().optional(),
    city: z.string().optional(),
    state: z.string().optional(),
    zipCode: z.string().regex(zipCodeRegex, 'Please enter a valid ZIP code').optional().or(z.literal('')),
  }),

  updatePreferences: z.object({
    language: z.enum(['en', 'es', 'fr']).default('en'),
    timezone: z.string().default('America/New_York'),
    currency: z.enum(['USD', 'EUR', 'GBP']).default('USD'),
    notifications: z.object({
      email: z.boolean().default(true),
      sms: z.boolean().default(false),
      push: z.boolean().default(true),
    }),
  }),
};

// Claim Schemas
export const claimSchemas = {
  newClaim: z.object({
    policyId: z.string().min(1, 'Please select a policy'),
    type: z.string().min(1, 'Please select a claim type'),
    incidentDate: z.string().min(1, 'Incident date is required'),
    location: z.string().optional(),
    description: z.string().min(10, 'Please provide a detailed description (minimum 10 characters)'),
    estimatedAmount: z.number().min(0, 'Amount must be positive').optional(),
    policeReportNumber: z.string().optional(),
    witnesses: z.string().optional(),
  }),

  updateClaim: z.object({
    description: z.string().min(10, 'Please provide a detailed description (minimum 10 characters)').optional(),
    estimatedAmount: z.number().min(0, 'Amount must be positive').optional(),
    additionalInfo: z.string().optional(),
  }),

  claimComment: z.object({
    claimId: z.string().min(1, 'Claim ID is required'),
    comment: z.string().min(1, 'Comment cannot be empty'),
  }),
};

// Payment Schemas
export const paymentSchemas = {
  makePayment: z.object({
    policyId: z.string().min(1, 'Please select a policy'),
    amount: z.number().min(0.01, 'Amount must be greater than $0.01'),
    paymentMethodId: z.string().min(1, 'Please select a payment method'),
    saveCard: z.boolean().optional(),
  }),

  addPaymentMethod: z.object({
    cardNumber: z.string()
      // People type card numbers in groups; keep only the digits
      .transform((value) => value.replace(/[ -]/g, ''))
      .pipe(z.string()
      .min(13, 'Card number must be at least 13 digits')
      .max(19, 'Card number must be at most 19 digits')
      .regex(/^\d+$/, 'Card number must contain only digits')),
    expiryMonth: z.number().min(1).max(12),
    expiryYear: z.number().min(new Date().getFullYear()),
    cvv: z.string().min(3, 'CVV must be at least 3 digits').max(4, 'CVV must be at most 4 digits'),
    cardholderName: z.string().min(1, 'Cardholder name is required'),
    nickname: z.string().optional(),
    isDefault: z.boolean().optional(),
  }),

  updatePaymentMethod: z.object({
    nickname: z.string().optional(),
    isDefault: z.boolean().optional(),
  }),
};