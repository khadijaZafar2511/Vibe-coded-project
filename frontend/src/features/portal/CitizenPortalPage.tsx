import { FilePlus2, Inbox } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PageHeader } from '@/components/layout/PageHeader';
import { StaffShellLayout } from '@/components/layout/StaffShellLayout';
import { EmptyState } from '@/components/shared/EmptyState';
import { RoleBadge } from '@/components/shared/RoleBadge';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';

export function CitizenPortalPage() {
  const { user } = useAuth();

  return (
    <StaffShellLayout pageContextTitle="Citizen Reporting Portal">
      <div className="space-y-6">
        <PageHeader
          title={`Welcome, ${user?.name ?? 'Citizen'}`}
          description="Your authenticated citizen session is active. Full report submission and live tracking arrive in Phase 2."
          badge={user ? <RoleBadge role={user.role} /> : null}
          actions={
            <Button variant="accent" size="sm" asChild>
              <Link to="/preview/report-form">
                <FilePlus2 className="h-4 w-4" aria-hidden="true" />
                <span>Inspect Report Layout Preview</span>
              </Link>
            </Button>
          }
        />

        <EmptyState
          icon={Inbox}
          title="No submitted reports in Phase 1"
          description="Phase 1 establishes secure authentication, role protection, and the UI foundation. Live citizen reporting and status timelines will be enabled in Phase 2."
          action={
            <Button variant="outline" size="sm" asChild>
              <Link to="/preview/report-form">Preview Report Form Layout</Link>
            </Button>
          }
        />
      </div>
    </StaffShellLayout>
  );
}
