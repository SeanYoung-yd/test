export function hasPermission(me: { permissions: string[] } | null | undefined, permission: string): boolean {
  if (!me) return false;
  return me.permissions.includes(permission);
}

export function hasAnyPermission(me: { permissions: string[] } | null | undefined, permissions: string[]): boolean {
  if (!me) return false;
  return permissions.some((p) => me.permissions.includes(p));
}

export function hasAdminAccess(me: { permissions: string[] } | null | undefined): boolean {
  if (!me) return false;
  return me.permissions.some((p) => p.startsWith('admin:'));
}
