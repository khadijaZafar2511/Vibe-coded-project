import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PageHeader } from '@/components/layout/PageHeader';
import { StaffShellLayout } from '@/components/layout/StaffShellLayout';
import { ErrorState } from '@/components/shared/ErrorState';
import { LoadingState } from '@/components/shared/LoadingState';
import { RoleBadge } from '@/components/shared/RoleBadge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/hooks/useAuth';
import {
  getIncidentStats,
  listIncidents,
  type IncidentStats,
} from '@/services/incidentService';
import type { IncidentDto } from '@/types/incident';
import { INCIDENT_STATUS_LABELS } from '@/types/incident';

export function AdminPortalPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState<IncidentStats | null>(null);
  const [incidents, setIncidents] = useState<IncidentDto[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [statsResult, incidentsResult] = await Promise.all([
        getIncidentStats(),
        listIncidents({ pageSize: 20, sort: '-createdAt', search: search || undefined }),
      ]);
      setStats(statsResult);
      setIncidents(incidentsResult.incidents);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load command center.');
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <StaffShellLayout pageContextTitle="City Administrator Workspace">
      <div className="space-y-6">
        <PageHeader
          title="Administrator Workspace"
          description="Live incident overview, assignment queue and workflow review."
          badge={user ? <RoleBadge role={user.role} /> : null}
        />

        {loading ? <LoadingState rows={5} /> : null}
        {error ? <ErrorState message={error} onRetry={() => void load()} /> : null}
        {!loading && stats ? (
          <>
            <div className="grid gap-4 sm:grid-cols-3">
              {[
                { label: 'Total incidents', value: stats.total },
                { label: 'Unresolved active', value: stats.unresolved },
                { label: 'High / critical', value: stats.highCritical },
              ].map((item) => (
                <Card key={item.label}>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-xs font-medium uppercase text-muted-foreground">
                      {item.label}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="font-mono text-2xl font-bold">
                    {item.value}
                  </CardContent>
                </Card>
              ))}
            </div>

            <div className="flex gap-2">
              <Input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search reference, title or description"
              />
              <Button onClick={() => void load()}>Search</Button>
            </div>

            <div className="grid gap-4 lg:grid-cols-3">
              {[
                { title: 'By status', values: stats.byStatus, labelKey: 'status' },
                { title: 'By category', values: stats.byCategory, labelKey: 'category' },
                { title: 'By priority', values: stats.byPriority, labelKey: 'tier' },
              ].map((group) => (
                <Card key={group.title}>
                  <CardHeader>
                    <CardTitle className="text-sm">{group.title}</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    {group.values.length === 0 ? (
                      <p className="text-xs text-muted-foreground">No data.</p>
                    ) : group.values.map((item) => (
                      <div key={String(item[group.labelKey as keyof typeof item])} className="flex justify-between text-sm">
                        <span className="text-muted-foreground">
                          {String(item[group.labelKey as keyof typeof item] ?? 'Unknown')}
                        </span>
                        <span className="font-mono font-semibold">
                          {item.count}
                        </span>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              ))}
            </div>

            <Card>
              <CardHeader>
                <CardTitle>Incident Queue</CardTitle>
              </CardHeader>
              <CardContent>
                {incidents.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No incidents match this view.</p>
                ) : (
                  <div className="space-y-3">
                    {incidents.map((incident) => (
                      <div key={incident.id} className="flex flex-col gap-3 rounded-md border p-4 sm:flex-row sm:items-center sm:justify-between">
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
                          <Link to={`/incidents/${incident.id}`}>Review</Link>
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </>
        ) : null}
      </div>
    </StaffShellLayout>
  );
}
