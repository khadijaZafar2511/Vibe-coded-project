import { Activity } from 'lucide-react';
import { cn } from '@/lib/utils';

interface BrandLogoProps {
  className?: string;
  showTagline?: boolean;
}

export function BrandLogo({ className, showTagline = false }: BrandLogoProps) {
  return (
    <div className={cn('inline-flex items-center gap-2.5', className)}>
      <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm">
        <Activity className="h-5 w-5 text-teal-400" aria-hidden="true" />
      </span>
      <div className="flex flex-col">
        <span className="text-base font-bold tracking-tight text-foreground leading-none">
          CivicPulse <span className="text-accent">AI</span>
        </span>
        {showTagline ? (
          <span className="mt-1 text-[11px] font-medium text-muted-foreground leading-none">
            The Intelligence Layer for Smarter Cities
          </span>
        ) : null}
      </div>
    </div>
  );
}
