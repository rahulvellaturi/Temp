// API Endpoints
export const API_ENDPOINTS = {
  AUTH: {
    LOGIN: '/auth/login',
    REGISTER: '/auth/register',
    ME: '/auth/me',
    REFRESH: '/auth/refresh',
    LOGOUT: '/auth/logout',
    CHANGE_PASSWORD: '/auth/change-password',
    FORGOT_PASSWORD: '/auth/forgot-password',
    RESET_PASSWORD: '/auth/reset-password',
    MFA: {
      SETUP: '/auth/mfa/setup',
      VERIFY: '/auth/mfa/verify',
      DISABLE: '/auth/mfa/disable',
    },
  },
  USERS: '/users',
  POLICIES: '/policies',
  CLAIMS: '/claims',
  PAYMENTS: '/payments',
  DOCUMENTS: '/documents',
  MESSAGES: '/messages',
} as const;

// Application Routes
export const ROUTES = {
  HOME: '/',
  LOGIN: '/login',
  REGISTER: '/register',
  FORGOT_PASSWORD: '/forgot-password',
  RESET_PASSWORD: '/reset-password',
  CLIENT: {
    ROOT: '/client',
    DASHBOARD: '/client',
    POLICIES: '/client/policies',
    CLAIMS: '/client/claims',
    PAYMENTS: '/client/payments',
    DOCUMENTS: '/client/documents',
    PROFILE: '/client/profile',
  },
  ADMIN: {
    ROOT: '/admin',
    DASHBOARD: '/admin',
    USERS: '/admin/users',
    POLICIES: '/admin/policies',
    CLAIMS: '/admin/claims',
    REPORTS: '/admin/reports',
  },
} as const;

// User Roles
export const USER_ROLES = {
  CLIENT: 'CLIENT',
  ADMIN: 'ADMIN',
  SUPER_ADMIN: 'SUPER_ADMIN',
  CLAIMS_ADJUSTER: 'CLAIMS_ADJUSTER',
  BILLING_SPECIALIST: 'BILLING_SPECIALIST',
} as const;

// UI Constants
export const UI = {
  BREAKPOINTS: {
    SM: 640,
    MD: 768,
    LG: 1024,
    XL: 1280,
    '2XL': 1536,
  },
  ANIMATION: {
    DURATION: {
      FAST: 150,
      NORMAL: 300,
      SLOW: 500,
    },
    EASING: {
      EASE_IN: 'ease-in',
      EASE_OUT: 'ease-out',
      EASE_IN_OUT: 'ease-in-out',
    },
  },
  NOTIFICATION: {
    DURATION: {
      SHORT: 3000,
      MEDIUM: 5000,
      LONG: 7000,
    },
    MAX_VISIBLE: 5,
  },
} as const;

// Environment Variables
export const ENV = {
  API_URL: process.env.REACT_APP_API_URL || 'http://localhost:5000/api',
  // Claim decisions and uploads stay in the browser until a refresh. Set REACT_APP_DEMO_MODE=false to save them (live use).
  DEMO_MODE: process.env.REACT_APP_DEMO_MODE !== 'false',
  NODE_ENV: process.env.NODE_ENV || 'development',
  VERSION: process.env.REACT_APP_VERSION || '1.0.0',
} as const;

// Default Values
export const DEFAULTS = {
  PAGINATION: {
    PAGE: 1,
    LIMIT: 20,
    MAX_LIMIT: 100,
  },
  DEBOUNCE_DELAY: 300,
  RETRY_ATTEMPTS: 3,
  TIMEOUT: 30000,
} as const;
export type Routes = typeof ROUTES;
export type UserRole = keyof typeof USER_ROLES;
