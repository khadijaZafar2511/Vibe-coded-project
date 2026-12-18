import { LayoutDashboard } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PageHeader } from '@/components/layout/PageHeader';
import { StaffShellLayout } from '@/components/layout/StaffShellLayout';
import { EmptyState } from '@/components/shared/EmptyState';
import { RoleBadge } from '@/components/shared/RoleBadge';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';

export function AdminPortalPage() {
  const { user } = useAuth();

  return (
    <StaffShellLayout pageContextTitle="City Administrator Workspace">
      <div className="space-y-6">
        <PageHeader
          title="Administrator Workspace"
          description="Authenticated via HttpOnly JWT cookie and backend RBAC. Live triage, duplicate review, and priority queues connect in Phases 3–4."
          badge={user ? <RoleBadge role={user.role} /> : null}
          actions={
            <Button size="sm" asChild>
              <Link to="/preview/command-center">Open Command Center Layout Preview</Link>
            </Button>
          }
        />

        <EmptyState
          icon={LayoutDashboard}
          title="Command Center API integration scheduled for Phases 3–4"
          description="Use the representative layout preview to review the KPI grid, map/list toggle, priority queue, and incident review layout."
          action={
            <Button variant="outline" size="sm" asChild>
              <Link to="/preview/incident-detail">Open Incident Detail Layout Preview</Link>
            </Button>
          }
        />
      </div>
    </StaffShellLayout>
  );
}
