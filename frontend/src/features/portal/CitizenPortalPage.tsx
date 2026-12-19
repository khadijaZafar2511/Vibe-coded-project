import { useEffect, useState } from 'react';
import { FilePlus2, Inbox } from 'lucide-react';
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

export function CitizenPortalPage() {
  const { user } = useAuth();
  const [incidents, setIncidents] = useState<IncidentDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await listIncidents({ pageSize: 20, sort: '-createdAt' });
      setIncidents(result.incidents);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load reports.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  return (
    <StaffShellLayout pageContextTitle="Citizen Reporting Portal">
      <div className="space-y-6">
        <PageHeader
          title={`Welcome, ${user?.name ?? 'Citizen'}`}
          description="Submit civic reports and track their persisted status timeline."
          badge={user ? <RoleBadge role={user.role} /> : null}
          actions={
            <Button variant="accent" size="sm" asChild>
              <Link to="/report">
                <FilePlus2 className="h-4 w-4" />
                <span>Report an Incident</span>
              </Link>
            </Button>
          }
        />

        {loading ? <LoadingState rows={4} /> : null}
        {error ? <ErrorState message={error} onRetry={() => void load()} /> : null}
        {!loading && !error && incidents.length === 0 ? (
          <EmptyState
            icon={Inbox}
            title="No submitted reports"
            description="Report a civic issue to create the first tracked incident."
            action={
              <Button variant="outline" size="sm" asChild>
                <Link to="/report">Report an Incident</Link>
              </Button>
            }
          />
        ) : null}
        {!loading && incidents.length > 0 ? (
          <div className="grid gap-4 md:grid-cols-2">
            {incidents.map((incident) => (
              <div key={incident.id} className="rounded-lg border bg-card p-5">
                <div className="flex justify-between gap-3">
                  <p className="font-mono text-xs font-semibold text-primary">
                    {incident.referenceCode}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {INCIDENT_STATUS_LABELS[incident.status]}
                  </p>
                </div>
                <h3 className="mt-2 font-semibold">{incident.title}</h3>
                <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
                  {incident.description}
                </p>
                <Button className="mt-4" variant="outline" size="sm" asChild>
                  <Link to={`/incidents/${incident.id}`}>View Report</Link>
                </Button>
              </div>
            ))}
          </div>
        ) : null}
      </div>
    </StaffShellLayout>
  );
}
