/** What each staff role can do. The API enforces the same rules; this only hides dead ends. */
const ADMINS = ['ADMIN', 'SUPER_ADMIN'];

const grant = (...roles: string[]) => (role?: string) => [...ADMINS, ...roles].includes(role ?? '');

export const canManage = grant();
export const canViewUsers = grant('AGENT', 'CUSTOMER_SUPPORT', 'AUDITOR');
export const canSell = grant('AGENT');
export const canUnderwrite = grant('UNDERWRITER');
export const canViewRequests = grant('UNDERWRITER', 'AUDITOR');
export const canViewClaims = grant('CLAIMS_ADJUSTER', 'CUSTOMER_SUPPORT', 'AUDITOR');
export const canDecideClaims = grant('CLAIMS_ADJUSTER');
export const canAudit = grant('AUDITOR');

export const STAFF_ROLES = [
  'ADMIN', 'SUPER_ADMIN', 'AGENT', 'UNDERWRITER', 'CLAIMS_ADJUSTER',
  'BILLING_SPECIALIST', 'CUSTOMER_SUPPORT', 'AUDITOR',
];

export const roleName = (role: string) =>
  role.toLowerCase().replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

export const canOpen = (path: string, role?: string) => {
  if (path.startsWith('/admin/users')) return canViewUsers(role);
  if (path.startsWith('/admin/claims')) return canViewClaims(role);
  if (path.startsWith('/admin/underwriting')) return canViewRequests(role);
  if (path.startsWith('/admin/audit')) return canAudit(role);
  return true;
};
