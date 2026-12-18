import {
  AlertOctagon,
  AlertTriangle,
  ArrowDownCircle,
  MinusCircle,
  type LucideIcon,
} from 'lucide-react';
import { Badge, type BadgeProps } from '@/components/ui/badge';
import { PRIORITY_TIER_LABELS, type PriorityTier } from '@/types/incident';

const PRIORITY_CONFIG: Record<
  PriorityTier,
  { variant: BadgeProps['variant']; icon: LucideIcon }
> = {
  low: { variant: 'neutral', icon: ArrowDownCircle },
  medium: { variant: 'info', icon: MinusCircle },
  high: { variant: 'warning', icon: AlertTriangle },
  critical: { variant: 'danger', icon: AlertOctagon },
};

interface PriorityBadgeProps {
  tier: PriorityTier;
  score?: number | null;
}

export function PriorityBadge({ tier, score }: PriorityBadgeProps) {
  const { variant, icon: Icon } = PRIORITY_CONFIG[tier];
  return (
    <Badge variant={variant}>
      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
      <span>{PRIORITY_TIER_LABELS[tier]}</span>
      {typeof score === 'number' ? (
        <span className="font-mono text-[11px] font-semibold opacity-90">({score})</span>
      ) : null}
    </Badge>
  );
}
