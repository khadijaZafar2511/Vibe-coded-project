import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { StaffShellLayout } from '@/components/layout/StaffShellLayout';
import { LoadingState } from '@/components/shared/LoadingState';
import { ErrorState } from '@/components/shared/ErrorState';
import { PageHeader } from '@/components/layout/PageHeader';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useAuth } from '@/hooks/useAuth';
import {
  assignIncident,
  getDuplicateCandidates,
  getIncident,
  getIncidentEvents,
  overridePriority,
  reopenIncident,
  rejectIncident,
  reviewDuplicate,
  submitProgress,
  submitResolution,
  verifyResolution,
  updateIncidentStatus,
  type DuplicateCandidate,
  type IncidentEventDto,
} from '@/services/incidentService';
import type { IncidentDto } from '@/types/incident';
import { INCIDENT_CATEGORY_LABELS, INCIDENT_STATUS_LABELS, PRIORITY_TIER_LABELS } from '@/types/incident';

export function IncidentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const [incident, setIncident] = useState<IncidentDto | null>(null);
  const [events, setEvents] = useState<IncidentEventDto[]>([]);
  const [candidates, setCandidates] = useState<DuplicateCandidate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [departmentId, setDepartmentId] = useState('');
  const [actionNote, setActionNote] = useState('');
  const [priorityScore, setPriorityScore] = useState('50');
  const [priorityReason, setPriorityReason] = useState('');

  const load = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const [incidentResult, eventResult] = await Promise.all([
        getIncident(id),
        getIncidentEvents(id),
      ]);
      setIncident(incidentResult);
      setEvents(eventResult);
      if (user?.role === 'admin') {
        try {
          setCandidates(await getDuplicateCandidates(id));
        } catch {
          setCandidates([]);
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load this incident.');
    } finally {
      setLoading(false);
    }
  }, [id, user?.role]);

  useEffect(() => {
    void load();
  }, [load]);

  const refreshIncident = async (next: IncidentDto) => {
    setIncident(next);
    if (id) {
      setEvents(await getIncidentEvents(id));
    }
  };

  const runAction = async (action: () => Promise<IncidentDto>) => {
    setActionError(null);
    try {
      await refreshIncident(await action());
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to complete this action.');
    }
  };

  return (
    <StaffShellLayout pageContextTitle="Incident Detail">
      <div className="space-y-6">
        {loading ? <LoadingState rows={5} /> : null}
        {error ? <ErrorState message={error} onRetry={() => void load()} /> : null}
        {actionError ? <ErrorState title="Action failed" message={actionError} /> : null}
        {incident ? (
          <>
            <PageHeader
              title={incident.title}
              description={`${INCIDENT_CATEGORY_LABELS[incident.category]} · ${incident.location.addressSummary || incident.location.areaName || 'Location summary unavailable'}`}
              badge={
                <div className="flex flex-wrap gap-2">
                  <Badge variant="outline">{incident.referenceCode}</Badge>
                  <Badge variant="secondary">{INCIDENT_STATUS_LABELS[incident.status]}</Badge>
                  {incident.priority?.calculatedTier ? (
                    <Badge variant="outline">
                      {PRIORITY_TIER_LABELS[incident.priority.calculatedTier]}
                      {incident.priority.calculatedScore !== null
                        ? ` (${incident.priority.calculatedScore})`
                        : ''}
                    </Badge>
                  ) : null}
                </div>
              }
              actions={
                <Button variant="outline" size="sm" asChild>
                  <Link to={user?.role === 'admin' ? '/admin' : user?.role === 'officer' ? '/officer' : '/citizen'}>
                    Back to workspace
                  </Link>
                </Button>
              }
            />

            <div className="grid gap-6 lg:grid-cols-12">
              <div className="space-y-6 lg:col-span-7">
                <Card>
                  <CardHeader>
                    <CardTitle>Incident Information</CardTitle>
                    <CardDescription>Original citizen-provided report details.</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3 text-sm">
                    <p className="leading-relaxed">{incident.description}</p>
                    <p className="text-xs text-muted-foreground">
                      Coordinates: {incident.location.coordinates[1]}, {incident.location.coordinates[0]}
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>AI Analysis</CardTitle>
                    <CardDescription>AI status and uncertainty, when available.</CardDescription>
                  </CardHeader>
                  <CardContent className="text-sm">
                    {incident.aiAnalysis?.status === 'skipped' ? (
                      <p className="text-muted-foreground">
                        AI analysis is unavailable because no provider is configured. Original report data remains unchanged.
                      </p>
                    ) : incident.aiAnalysis ? (
                      <div className="space-y-2">
                        <p>Status: {incident.aiAnalysis.status}</p>
                        {incident.aiAnalysis.suggestedCategory ? (
                          <p>Suggested category: {INCIDENT_CATEGORY_LABELS[incident.aiAnalysis.suggestedCategory]}</p>
                        ) : null}
                        {incident.aiAnalysis.explanation ? (
                          <p>{incident.aiAnalysis.explanation}</p>
                        ) : null}
                      </div>
                    ) : (
                      <p className="text-muted-foreground">AI analysis not yet available.</p>
                    )}
                  </CardContent>
                </Card>

                {user?.role === 'admin' ? (
                  <Card>
                    <CardHeader>
                      <CardTitle>Possible Duplicate Candidates</CardTitle>
                      <CardDescription>Human review is required before confirmation.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      {candidates.length === 0 ? (
                        <p className="text-sm text-muted-foreground">No nearby candidates found.</p>
                      ) : candidates.map((candidate) => (
                        <div key={candidate.incident.id} className="rounded-md border p-3">
                          <div className="flex flex-wrap justify-between gap-2">
                            <p className="font-mono text-xs font-semibold">{candidate.incident.referenceCode}</p>
                            <Badge variant="outline">{candidate.matchScore}% match</Badge>
                          </div>
                          <p className="mt-1 text-sm">{candidate.incident.title}</p>
                          <p className="text-xs text-muted-foreground">
                            {candidate.distanceMeters} m away · {candidate.reason}
                          </p>
                          <div className="mt-3 flex gap-2">
                            <Button
                              size="sm"
                              onClick={() =>
                                void runAction(() =>
                                  reviewDuplicate(incident.id, candidate.incident.id, 'confirmed'),
                                )
                              }
                            >
                              Confirm
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() =>
                                void runAction(() =>
                                  reviewDuplicate(incident.id, candidate.incident.id, 'rejected'),
                                )
                              }
                            >
                              Reject
                            </Button>
                          </div>
                        </div>
                      ))}
                    </CardContent>
                  </Card>
                ) : null}
              </div>

              <div className="space-y-6 lg:col-span-5">
                {user?.role === 'admin' ? (
                  <Card>
                    <CardHeader>
                      <CardTitle>Administrator Actions</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {incident.status === 'submitted' ? (
                        <Button
                          className="w-full"
                          onClick={() =>
                            void runAction(() => updateIncidentStatus(incident.id, 'under_review'))
                          }
                        >
                          Begin Review
                        </Button>
                      ) : null}
                      {incident.status === 'under_review' ? (
                        <>
                          <Input
                            value={departmentId}
                            onChange={(event) => setDepartmentId(event.target.value)}
                            placeholder="Department ID"
                          />
                          <Button
                            className="w-full"
                            disabled={!departmentId}
                            onClick={() =>
                              void runAction(() => assignIncident(incident.id, departmentId))
                            }
                          >
                            Assign Department
                          </Button>
                          <Textarea
                            value={actionNote}
                            onChange={(event) => setActionNote(event.target.value)}
                            placeholder="Rejection reason"
                          />
                          <Button
                            variant="outline"
                            className="w-full"
                            disabled={!actionNote.trim()}
                            onClick={() =>
                              void runAction(() => rejectIncident(incident.id, actionNote))
                            }
                          >
                            Reject Incident
                          </Button>
                        </>
                      ) : null}
                      {incident.status === 'awaiting_verification' ? (
                        <>
                          <Textarea
                            value={actionNote}
                            onChange={(event) => setActionNote(event.target.value)}
                            placeholder="Verification or further-work note"
                          />
                          <Button
                            className="w-full"
                            disabled={!actionNote.trim()}
                            onClick={() =>
                              void runAction(() =>
                                verifyResolution(incident.id, 'approved', actionNote),
                              )
                            }
                          >
                            Approve Resolution
                          </Button>
                          <Button
                            variant="outline"
                            className="w-full"
                            disabled={!actionNote.trim()}
                            onClick={() =>
                              void runAction(() =>
                                verifyResolution(incident.id, 'rejected', actionNote),
                              )
                            }
                          >
                            Request Further Work
                          </Button>
                        </>
                      ) : null}
                      {(incident.status === 'resolved' || incident.status === 'rejected') ? (
                        <>
                          <Textarea
                            value={actionNote}
                            onChange={(event) => setActionNote(event.target.value)}
                            placeholder="Reopening reason"
                          />
                          <Button
                            variant="outline"
                            className="w-full"
                            disabled={!actionNote.trim()}
                            onClick={() =>
                              void runAction(() => reopenIncident(incident.id, actionNote))
                            }
                          >
                            Reopen Incident
                          </Button>
                        </>
                      ) : null}
                      <div className="grid grid-cols-2 gap-2">
                        <Input
                          type="number"
                          min="0"
                          max="100"
                          value={priorityScore}
                          onChange={(event) => setPriorityScore(event.target.value)}
                        />
                        <Input
                          value={priorityReason}
                          onChange={(event) => setPriorityReason(event.target.value)}
                          placeholder="Override reason"
                        />
                      </div>
                      <Button
                        variant="outline"
                        className="w-full"
                        disabled={!priorityReason.trim()}
                        onClick={() =>
                          void runAction(() =>
                            overridePriority(
                              incident.id,
                              Number(priorityScore),
                              priorityReason,
                            ),
                          )
                        }
                      >
                        Override Priority
                      </Button>
                    </CardContent>
                  </Card>
                ) : null}

                {user?.role === 'officer' ? (
                  <Card>
                    <CardHeader>
                      <CardTitle>Officer Actions</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      {incident.status === 'assigned' ? (
                        <Button
                          className="w-full"
                          onClick={() =>
                            void runAction(() => updateIncidentStatus(incident.id, 'in_progress'))
                          }
                        >
                          Start Work
                        </Button>
                      ) : null}
                      {incident.status === 'in_progress' ? (
                        <>
                          <Textarea
                            value={actionNote}
                            onChange={(event) => setActionNote(event.target.value)}
                            placeholder="Progress or resolution note"
                          />
                          <Button
                            variant="outline"
                            className="w-full"
                            disabled={!actionNote.trim()}
                            onClick={() =>
                              void runAction(() => submitProgress(incident.id, actionNote))
                            }
                          >
                            Submit Progress
                          </Button>
                          <Button
                            className="w-full"
                            disabled={!actionNote.trim()}
                            onClick={() =>
                              void runAction(() => submitResolution(incident.id, actionNote))
                            }
                          >
                            Submit Resolution
                          </Button>
                        </>
                      ) : null}
                    </CardContent>
                  </Card>
                ) : null}

                <Card>
                  <CardHeader>
                    <CardTitle>Status Timeline</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {events.length === 0 ? (
                      <p className="text-sm text-muted-foreground">No history events recorded.</p>
                    ) : events.map((event) => (
                      <div key={event.id} className="border-l-2 border-primary pl-3">
                        <p className="text-sm font-medium">{event.action.replaceAll('_', ' ')}</p>
                        <p className="text-xs text-muted-foreground">
                          {new Date(event.createdAt).toLocaleString()} · {event.actorRole}
                        </p>
                        {event.note ? <p className="mt-1 text-xs">{event.note}</p> : null}
                      </div>
                    ))}
                  </CardContent>
                </Card>
              </div>
            </div>
          </>
        ) : null}
      </div>
    </StaffShellLayout>
  );
}
