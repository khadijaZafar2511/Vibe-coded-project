import { ClipboardList } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PageHeader } from '@/components/layout/PageHeader';
import { StaffShellLayout } from '@/components/layout/StaffShellLayout';
import { EmptyState } from '@/components/shared/EmptyState';
import { RoleBadge } from '@/components/shared/RoleBadge';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';

export function OfficerPortalPage() {
  const { user } = useAuth();

  return (
    <StaffShellLayout pageContextTitle="Department Officer Work Queue">
      <div className="space-y-6">
        <PageHeader
          title="Department Work Queue"
          description="Scoped to your authorized department and assignments on the backend. Live work updates and after-photo evidence arrive in Phase 4."
          badge={user ? <RoleBadge role={user.role} /> : null}
          actions={
            <Button size="sm" asChild>
              <Link to="/preview/incident-detail">Inspect Incident Detail Layout</Link>
            </Button>
          }
        />

        <EmptyState
          icon={ClipboardList}
          title="Assigned work queue connects in Phase 4"
          description="Department-scoped incident fetching, progress notes, and resolution evidence upload will appear here once incident workflows are connected."
        />
      </div>
    </StaffShellLayout>
  );
}
