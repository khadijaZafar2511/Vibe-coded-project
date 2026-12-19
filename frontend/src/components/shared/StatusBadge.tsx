import {
  CheckCircle2,
  Clock,
  Eye,
  Inbox,
  UserCheck,
  XCircle,
  type LucideIcon,
} from 'lucide-react';
import { Badge, type BadgeProps } from '@/components/ui/badge';
import { INCIDENT_STATUS_LABELS, type IncidentStatus } from '@/types/incident';

const STATUS_CONFIG: Record<
  IncidentStatus,
  { variant: BadgeProps['variant']; icon: LucideIcon }
> = {
  submitted: { variant: 'info', icon: Inbox },
  under_review: { variant: 'warning', icon: Eye },
  assigned: { variant: 'accent', icon: UserCheck },
  in_progress: { variant: 'warning', icon: Clock },
  awaiting_verification: { variant: 'accent', icon: Eye },
  resolved: { variant: 'success', icon: CheckCircle2 },
  rejected: { variant: 'neutral', icon: XCircle },
  reopened: { variant: 'warning', icon: Clock },
};

export function StatusBadge({ status }: { status: IncidentStatus }) {
  const { variant, icon: Icon } = STATUS_CONFIG[status];
  return (
    <Badge variant={variant}>
      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
      <span>{INCIDENT_STATUS_LABELS[status]}</span>
    </Badge>
  );
}
