import { ShieldCheck, User, Wrench } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import type { UserRole } from '@/types/auth';

const ROLE_META: Record<UserRole, { label: string; icon: typeof User }> = {
  citizen: { label: 'Citizen', icon: User },
  admin: { label: 'City Administrator', icon: ShieldCheck },
  officer: { label: 'Department Officer', icon: Wrench },
};

export function RoleBadge({ role }: { role: UserRole }) {
  const { label, icon: Icon } = ROLE_META[role];
  return (
    <Badge variant={role === 'admin' ? 'default' : role === 'officer' ? 'accent' : 'secondary'}>
      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
      <span>{label}</span>
    </Badge>
  );
}
