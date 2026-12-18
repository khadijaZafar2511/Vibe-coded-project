import type { UserRole } from '@/types/auth';

export function getDefaultRouteForRole(role: UserRole): string {
  switch (role) {
    case 'admin':
      return '/admin';
    case 'officer':
      return '/officer';
    case 'citizen':
    default:
      return '/citizen';
  }
}
