import { useEffect, useState } from 'react';
import { ClipboardList } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PageHeader } from '@/components/layout/PageHeader';
import { StaffShellLayout } from '@/components/layout/StaffShellLayout';
import { EmptyState } from '@/components/shared/EmptyState';
import { ErrorState } from '@/components/shared/ErrorState';
import { LoadingState } from '@/components/shared/LoadingState';
import { RoleBadge } from '@/components/shared/RoleBadge';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { listIncidents } from '@/services/incidentService';
import type { IncidentDto } from '@/types/incident';
import { INCIDENT_STATUS_LABELS } from '@/types/incident';

export function OfficerPortalPage() {
  const { user } = useAuth();
  const [incidents, setIncidents] = useState<IncidentDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await listIncidents({ pageSize: 50, sort: '-createdAt' });
      setIncidents(result.incidents);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load assigned work.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  return (
    <StaffShellLayout pageContextTitle="Department Officer Work Queue">
      <div className="space-y-6">
        <PageHeader
          title="Department Work Queue"
          description="Authorized assigned incidents and department work."
          badge={user ? <RoleBadge role={user.role} /> : null}
        />

        {loading ? <LoadingState rows={5} /> : null}
        {error ? <ErrorState message={error} onRetry={() => void load()} /> : null}
        {!loading && !error && incidents.length === 0 ? (
          <EmptyState
            icon={ClipboardList}
            title="No assigned work"
            description="No incidents are currently visible for this officer or department."
          />
        ) : null}
        {!loading && incidents.length > 0 ? (
          <div className="space-y-3">
            {incidents.map((incident) => (
              <div key={incident.id} className="flex flex-col gap-3 rounded-lg border p-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="font-mono text-xs font-semibold text-primary">
                    {incident.referenceCode}
                  </p>
                  <p className="font-medium">{incident.title}</p>
                  <p className="text-xs text-muted-foreground">
                    {INCIDENT_STATUS_LABELS[incident.status]}
                  </p>
                </div>
                <Button size="sm" variant="outline" asChild>
                  <Link to={`/incidents/${incident.id}`}>Open Incident</Link>
                </Button>
              </div>
            ))}
          </div>
        ) : null}
      </div>
    </StaffShellLayout>
  );
}
