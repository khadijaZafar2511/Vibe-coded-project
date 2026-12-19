import {
  ArrowRight,
  BrainCircuit,
  CheckCircle2,
  Construction,
  Droplets,
  GitMerge,
  LightbulbOff,
  MapPin,
  Scale,
  ShieldCheck,
  Trash2,
  Waves,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { PublicLayout } from '@/components/layout/PublicLayout';
import { PriorityBadge } from '@/components/shared/PriorityBadge';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/hooks/useAuth';
import { frontendConfig } from '@/lib/config';

const WORKFLOW_STEPS = [
  { step: '01', title: 'Report', detail: 'Citizen captures photo evidence, description, and confirms map pin.' },
  { step: '02', title: 'Understand', detail: 'AI suggests category, visual severity, and flags low-confidence cases.' },
  { step: '03', title: 'Group', detail: 'Geo + semantic similarity surfaces possible duplicates for admin review.' },
  { step: '04', title: 'Prioritize', detail: 'Deterministic 5-factor formula scores urgency with inspectable rationale.' },
  { step: '05', title: 'Act', detail: 'Department officers update progress and submit after-photo evidence.' },
  { step: '06', title: 'Track', detail: 'Administrators verify closure while citizens follow an auditable timeline.' },
] as const;

const ISSUE_CATEGORIES = [
  {
    title: 'Pothole & Road Damage',
    description: 'Surface craters, subsided tarmac, and hazard zones affecting transit.',
    icon: Construction,
  },
  {
    title: 'Garbage Accumulation',
    description: 'Overflowing collection points, uncollected waste, and illegal dumping.',
    icon: Trash2,
  },
  {
    title: 'Water Leakage',
    description: 'Burst distribution lines, valve leaks, and roadway flooding.',
    icon: Droplets,
  },
  {
    title: 'Broken Streetlight',
    description: 'Outages, damaged poles, and unlit pedestrian corridors.',
    icon: LightbulbOff,
  },
  {
    title: 'Sewerage Problem',
    description: 'Blocked drains, manhole overflows, and sanitation hazards.',
    icon: Waves,
  },
] as const;

const CAPABILITY_HIGHLIGHTS = [
  {
    title: 'Evidence-Led AI Analysis',
    description:
      'Vision + text suggestions remain clearly separated from confirmed human decisions and show confidence/uncertainty.',
    icon: BrainCircuit,
  },
  {
    title: 'Human-Reviewed Duplicate Intelligence',
    description:
      'Geospatial proximity and semantic embeddings surface possible matches—never auto-merging reports blindly.',
    icon: GitMerge,
  },
  {
    title: 'Transparent Priority Scoring',
    description:
      'Deterministic formula across severity, impact, sensitive proximity, age, and recurrence with audited overrides.',
    icon: Scale,
  },
  {
    title: 'Verified Resolution & Audit Trail',
    description:
      'Append-only incident events track every status change, assignment, and admin verification of after-photos.',
    icon: ShieldCheck,
  },
] as const;

export function LandingPage() {
  const { user } = useAuth();
  const reportTarget = user?.role === 'citizen' ? '/report' : user ? '/citizen' : '/register';

  return (
    <PublicLayout>
      {/* Hero Section */}
      <section className="border-b bg-surface">
        <div className="container grid gap-10 py-14 lg:grid-cols-12 lg:items-center lg:py-20">
          <div className="space-y-6 lg:col-span-7">
            <Badge variant="accent" className="w-fit">
              Civic Operations Platform · {frontendConfig.defaultCityName}
            </Badge>
            <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl lg:text-5xl">
              Turn citizen reports into{' '}
              <span className="text-primary">explainable, prioritized</span> city operations.
            </h1>
            <p className="max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              CivicPulse AI is the intelligence layer for smarter cities. Citizens report local
              infrastructure issues with verified map pins and photos; administrators receive
              advisory AI context, duplicate candidates, and transparent priority rationale.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Button variant="accent" size="lg" asChild>
                <Link to={reportTarget}>
                  <span>Report an Issue</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </Button>
              <Button variant="outline" size="lg" asChild>
                <Link to={user ? '/citizen' : '/login'}>
                  {user ? 'Open My Workspace' : 'Sign In to Account'}
                </Link>
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              Public sign-up is open for Citizens. City administrators and department officers sign
              in with provisioned credentials.
            </p>
          </div>

          {/* Operational Preview Card (Explicitly labelled as sample workflow preview) */}
          <div className="lg:col-span-5">
            <Card className="border-slate-200 bg-slate-50/70">
              <CardHeader className="border-b bg-surface pb-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-semibold text-primary">
                    CP-2026-SAMPLE
                  </span>
                  <Badge variant="outline">Illustrative Demo Card</Badge>
                </div>
                <CardTitle className="pt-1 text-base">
                  Water main leakage near transit junction
                </CardTitle>
                <CardDescription className="flex items-center gap-1.5 text-xs">
                  <MapPin className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                  <span>Confirmed citizen pin · Location privacy protected on public views</span>
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4 pt-4 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <StatusBadge status="under_review" />
                  <PriorityBadge tier="high" score={78} />
                </div>
                <div className="rounded-md border bg-surface p-3 text-xs">
                  <p className="font-semibold text-foreground">
                    AI Advisory Suggestion (Confidence 0.84)
                  </p>
                  <p className="mt-1 text-muted-foreground">
                    Visible surface pooling along curb. Flagged for admin confirmation and
                    comparison against 1 nearby report within 250m.
                  </p>
                </div>
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                    Deterministic factors inspectable
                  </span>
                  <Link
                    to="/preview/incident-detail"
                    className="font-semibold text-primary hover:underline"
                  >
                    Inspect layout →
                  </Link>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="container py-14">
        <div className="mb-8 max-w-2xl space-y-2">
          <h2 className="text-2xl font-bold tracking-tight">How CivicPulse AI Works</h2>
          <p className="text-sm text-muted-foreground">
            A six-stage operational lifecycle linking resident submissions to verified field
            resolution.
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {WORKFLOW_STEPS.map((item) => (
            <Card key={item.step}>
              <CardHeader className="pb-2">
                <span className="font-mono text-xs font-semibold text-accent">
                  STAGE {item.step}
                </span>
                <CardTitle className="text-base">{item.title}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">{item.detail}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* Supported Categories */}
      <section className="border-y bg-surface py-14">
        <div className="container">
          <div className="mb-8 max-w-2xl space-y-2">
            <h2 className="text-2xl font-bold tracking-tight">Civic Issue Categories</h2>
            <p className="text-sm text-muted-foreground">
              Consistent classification shared across citizen reporting, AI suggestions, queues, and
              city analytics.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {ISSUE_CATEGORIES.map((cat) => {
              const Icon = cat.icon;
              return (
                <Card key={cat.title} className="bg-background/60">
                  <CardHeader className="pb-2">
                    <div className="mb-2 flex h-9 w-9 items-center justify-center rounded-md bg-primary/10 text-primary">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </div>
                    <CardTitle className="text-sm">{cat.title}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      {cat.description}
                    </p>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* Intelligence Capabilities */}
      <section className="container py-14">
        <div className="mb-8 max-w-2xl space-y-2">
          <h2 className="text-2xl font-bold tracking-tight">The Intelligence Layer</h2>
          <p className="text-sm text-muted-foreground">
            Designed for accountability: AI assists triage while administrators retain authority
            over merges, priority overrides, and closure verification.
          </p>
        </div>
        <div className="grid gap-5 md:grid-cols-2">
          {CAPABILITY_HIGHLIGHTS.map((cap) => {
            const Icon = cap.icon;
            return (
              <Card key={cap.title}>
                <CardHeader className="flex flex-row items-start gap-3 space-y-0">
                  <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-accent">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div className="space-y-1">
                    <CardTitle className="text-base">{cap.title}</CardTitle>
                    <CardDescription className="text-sm leading-relaxed">
                      {cap.description}
                    </CardDescription>
                  </div>
                </CardHeader>
              </Card>
            );
          })}
        </div>

        {/* Explicitly Labelled Sample Metrics Banner */}
        <Card className="mt-10 border-slate-200 bg-primary text-primary-foreground">
          <CardContent className="grid gap-6 p-6 sm:grid-cols-4 sm:items-center">
            <div className="sm:col-span-2">
              <Badge variant="outline" className="border-teal-400/50 bg-white/10 text-teal-200">
                Sample Demo Snapshot (Not Live City Data)
              </Badge>
              <h3 className="mt-2 text-lg font-semibold">
                Explore the Phase 1 Representative UI Layouts
              </h3>
              <p className="mt-1 text-xs text-slate-300">
                Review the Citizen Report Form, Admin Command Center, and Incident Detail/Review
                layouts before Phase 2–4 API wiring.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-4 font-mono sm:col-span-2">
              <div className="rounded-md bg-white/10 p-3">
                <p className="text-[11px] uppercase text-slate-300">Sample Factors</p>
                <p className="mt-1 text-xl font-semibold text-white">5 Weighted</p>
              </div>
              <div className="rounded-md bg-white/10 p-3">
                <p className="text-[11px] uppercase text-slate-300">Audit Policy</p>
                <p className="mt-1 text-xl font-semibold text-teal-300">Append-Only</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </section>
    </PublicLayout>
  );
}
