import {
  AlertCircle,
  BrainCircuit,
  Clock,
  GitMerge,
  Scale,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { PageHeader } from '@/components/layout/PageHeader';
import { StaffShellLayout } from '@/components/layout/StaffShellLayout';
import { PriorityBadge } from '@/components/shared/PriorityBadge';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

const PRIORITY_FACTORS = [
  { label: 'Severity (S · 30%)', value: 82 },
  { label: 'Affected Population (A · 25%)', value: 75 },
  { label: 'Sensitive Location Proximity (L · 20%)', value: 90 },
  { label: 'Time Unresolved (T · 15%)', value: 45 },
  { label: 'Recurrence (R · 10%)', value: 60 },
] as const;

export function IncidentDetailPreview() {
  return (
    <StaffShellLayout
      previewRole="admin"
      pageContextTitle="Incident Detail & Review — Layout Preview"
    >
      <div className="space-y-6">
        <Alert variant="info">
          <AlertCircle className="h-4 w-4" aria-hidden="true" />
          <AlertTitle>Phase 1 Representative Layout Preview (Illustrative Sample)</AlertTitle>
          <AlertDescription>
            Demonstrates how original citizen evidence, advisory AI analysis, possible duplicate
            candidates, deterministic priority rationale, assignment, and append-only audit events
            are separated visually. Live controls are enabled in Phases 3–4.
          </AlertDescription>
        </Alert>

        <PageHeader
          title="Sewerage overflow near primary health clinic"
          description="District 4 · North Corridor · Submitted via Citizen Portal"
          badge={
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded bg-secondary px-2 py-0.5 font-mono text-xs font-semibold text-primary">
                CP-2026-014A
              </span>
              <StatusBadge status="under_review" />
              <PriorityBadge tier="critical" score={76} />
            </div>
          }
          actions={
            <Button variant="outline" size="sm" asChild>
              <Link to="/preview/command-center">← Back to Command Center Layout</Link>
            </Button>
          }
        />

        <div className="grid min-w-0 gap-6 lg:grid-cols-12">
          {/* Left Column: Evidence, AI Suggestion, Duplicates */}
          <div className="min-w-0 space-y-6 lg:col-span-7">
            <Card>
              <CardHeader>
                <CardTitle>Citizen Submission &amp; Evidence</CardTitle>
                <CardDescription>
                  Original citizen-provided facts preserved independently from AI suggestions.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4 text-sm">
                <p className="leading-relaxed text-foreground">
                  Blocked manhole overflowing onto pedestrian walkway outside the neighborhood
                  clinic entrance since early morning.
                </p>
                <div className="flex h-40 items-center justify-center rounded-md border bg-slate-100 text-xs text-muted-foreground">
                  Citizen Evidence Gallery Slot (Cloudinary Assets in Phase 2)
                </div>
              </CardContent>
            </Card>

            <Card className="border-sky-200/80">
              <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <BrainCircuit className="h-4 w-4 text-accent" aria-hidden="true" />
                    <CardTitle>AI Advisory Analysis</CardTitle>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="info">AI Suggestion · Not Confirmed Fact</Badge>
                    <Badge variant="warning">Human Review Flagged</Badge>
                  </div>
                </div>
                <CardDescription>
                  Confidence: <span className="font-mono font-semibold">0.79</span> · Model
                  output schema-validated on backend.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="rounded-md border bg-slate-50 p-3">
                    <p className="text-xs text-muted-foreground">Suggested Category</p>
                    <p className="font-semibold">Sewerage Problem</p>
                  </div>
                  <div className="rounded-md border bg-slate-50 p-3">
                    <p className="text-xs text-muted-foreground">Suggested Visual Severity</p>
                    <p className="font-semibold">High</p>
                  </div>
                </div>
                <div className="rounded-md border bg-slate-50 p-3 text-xs">
                  <p className="font-semibold text-foreground">Visible Evidence &amp; Rationale</p>
                  <p className="mt-1 text-muted-foreground">
                    Standing dark water surrounding drainage cover along paved sidewalk. Flagged for
                    human verification due to proximity to sensitive health facility mentioned in
                    text.
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <GitMerge className="h-4 w-4 text-primary" aria-hidden="true" />
                    <CardTitle>Possible Duplicate Candidates</CardTitle>
                  </div>
                  <Badge variant="warning">1 Pending Review</Badge>
                </div>
                <CardDescription>
                  Geospatial + semantic match candidates require explicit administrator confirmation.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="rounded-md border p-3 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-primary">
                      CP-2026-0119 · 65m away
                    </span>
                    <Badge variant="accent">Similarity 0.87</Badge>
                  </div>
                  <p className="mt-1.5 text-xs text-muted-foreground">
                    &ldquo;Drainage overflow near North Corridor clinic gate&rdquo; — Same category
                    within configured time window.
                  </p>
                  <div className="mt-3 flex gap-2">
                    <Button size="sm" variant="outline" disabled>
                      Confirm Duplicate (Phase 3)
                    </Button>
                    <Button size="sm" variant="ghost" disabled>
                      Reject Match
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Right Column: Priority, Assignment, Resolution & Audit */}
          <div className="min-w-0 space-y-6 lg:col-span-5">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Scale className="h-4 w-4 text-primary" aria-hidden="true" />
                    <CardTitle>Deterministic Priority</CardTitle>
                  </div>
                  <PriorityBadge tier="critical" score={76} />
                </div>
                <CardDescription>
                  Operational decision support only — not a validated safety assessment.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {PRIORITY_FACTORS.map((factor) => (
                  <div key={factor.label} className="space-y-1 text-xs">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">{factor.label}</span>
                      <span className="font-mono font-semibold">{factor.value}/100</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-secondary">
                      <div
                        className="h-full rounded-full bg-primary"
                        style={{ width: `${factor.value}%` }}
                      />
                    </div>
                  </div>
                ))}
                <Button variant="outline" size="sm" className="mt-2 w-full" disabled>
                  Override Priority with Reason (Phase 4)
                </Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <UserCheck className="h-4 w-4 text-primary" aria-hidden="true" />
                  <CardTitle>Assignment &amp; Resolution</CardTitle>
                </div>
              </CardHeader>
              <CardContent className="space-y-3 text-xs text-muted-foreground">
                <div className="rounded-md border bg-slate-50 p-3">
                  <p className="font-semibold text-foreground">Department Assignment</p>
                  <p className="mt-0.5">Water Supply &amp; Drainage (Ready for assignment)</p>
                </div>
                <div className="rounded-md border bg-slate-50 p-3">
                  <div className="flex items-center gap-1.5 font-semibold text-foreground">
                    <ShieldCheck className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                    <span>Closure Verification Rule</span>
                  </div>
                  <p className="mt-0.5">
                    Officer after-photo submission moves the incident to verification review—only an
                    administrator can mark final closure.
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-primary" aria-hidden="true" />
                  <CardTitle>Append-Only Audit Timeline</CardTitle>
                </div>
              </CardHeader>
              <CardContent className="space-y-3 text-xs">
                <div className="border-l-2 border-accent pl-3">
                  <p className="font-semibold text-foreground">Incident Submitted</p>
                  <p className="text-muted-foreground">Citizen confirmed pin · Event recorded</p>
                </div>
                <div className="border-l-2 border-slate-300 pl-3">
                  <p className="font-semibold text-foreground">AI Advisory &amp; Priority Scored</p>
                  <p className="text-muted-foreground">Flagged for human review</p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </StaffShellLayout>
  );
}
