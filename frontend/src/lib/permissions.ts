/** What each staff role can open. The API enforces the same rules; this only hides dead ends. */
export const canManage = (role?: string) => role === 'ADMIN' || role === 'SUPER_ADMIN';

export const canOpen = (path: string, role?: string) => {
  if (path.startsWith('/admin/users')) return canManage(role);
  if (path.startsWith('/admin/claims')) return canManage(role) || role === 'CLAIMS_ADJUSTER';
  return true;
};
