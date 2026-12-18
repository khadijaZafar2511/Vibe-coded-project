import { AlertCircle, Filter, ListFilter, Map as MapIcon, SlidersHorizontal } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PageHeader } from '@/components/layout/PageHeader';
import { StaffShellLayout } from '@/components/layout/StaffShellLayout';
import { PriorityBadge } from '@/components/shared/PriorityBadge';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import type { IncidentStatus, PriorityTier } from '@/types/incident';

interface PreviewIncidentRow {
  reference: string;
  title: string;
  category: string;
  area: string;
  status: IncidentStatus;
  tier: PriorityTier;
  score: number;
  age: string;
}

const SAMPLE_QUEUE: PreviewIncidentRow[] = [
  {
    reference: 'CP-2026-014A',
    title: 'Sewerage overflow near primary health clinic',
    category: 'Sewerage Problem',
    area: 'District 4 · North Corridor',
    status: 'under_review',
    tier: 'critical',
    score: 88,
    age: '2h ago',
  },
  {
    reference: 'CP-2026-013F',
    title: 'Water main leakage pooling at junction',
    category: 'Water Leakage',
    area: 'Central Ward · 4th Ave',
    status: 'assigned',
    tier: 'high',
    score: 76,
    age: '5h ago',
  },
  {
    reference: 'CP-2026-011C',
    title: 'Deep pothole obstructing transit lane',
    category: 'Pothole & Road Damage',
    area: 'East Sector · Market Rd',
    status: 'in_progress',
    tier: 'medium',
    score: 54,
    age: '1d ago',
  },
];

export function CommandCenterPreview() {
  return (
    <StaffShellLayout
      previewRole="admin"
      pageContextTitle="City Command Center — Layout Preview"
    >
      <div className="space-y-6">
        <Alert variant="info">
          <AlertCircle className="h-4 w-4" aria-hidden="true" />
          <AlertTitle>Phase 1 Representative Layout Preview (Sample Placeholder Data)</AlertTitle>
          <AlertDescription>
            This screen illustrates the Admin Command Center structure, KPI hierarchy, map/list
            toggle, and priority queue for layout review. Metrics and rows below are illustrative
            layout placeholders, not live city data.
          </AlertDescription>
        </Alert>

        <PageHeader
          title="City Command Center"
          description="Operational overview combining geospatial clustering, deterministic priority sorting, and human-reviewed AI triage."
          badge={<Badge variant="outline">Administrator View</Badge>}
          actions={
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" size="sm" disabled>
                <Filter className="h-4 w-4" aria-hidden="true" />
                <span>Filters (Phase 4)</span>
              </Button>
              <Button size="sm" asChild>
                <Link to="/preview/incident-detail">Inspect Incident Detail Layout →</Link>
              </Button>
            </div>
          }
        />

        {/* KPI Cards */}
        <section aria-label="Key operational indicators" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[
            { label: 'Total Incidents (Sample)', value: '42', sub: 'Filtered operational scope' },
            { label: 'Unresolved Active', value: '19', sub: 'Submitted through In Progress' },
            { label: 'High / Critical Priority', value: '7', sub: 'Deterministic decision support' },
            { label: 'Needs Human Review', value: '4', sub: 'AI low-confidence or duplicates' },
          ].map((kpi) => (
            <Card key={kpi.label}>
              <CardHeader className="pb-2">
                <CardDescription className="text-xs font-medium uppercase tracking-wide">
                  {kpi.label}
                </CardDescription>
                <CardTitle className="font-mono text-2xl font-bold">{kpi.value}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-xs text-muted-foreground">{kpi.sub}</p>
              </CardContent>
            </Card>
          ))}
        </section>

        {/* Map + Priority Queue Split */}
        <div className="grid min-w-0 gap-6 2xl:grid-cols-12">
          <Card className="min-w-0 2xl:col-span-5">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Geographic Incident View</CardTitle>
                <Badge variant="secondary">Privacy-Safe DTOs</Badge>
              </div>
              <CardDescription>
                Leaflet + OpenStreetMap view with accessible table/list fallback.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Tabs defaultValue="map">
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="map" className="gap-1.5">
                    <MapIcon className="h-3.5 w-3.5" aria-hidden="true" />
                    Map View
                  </TabsTrigger>
                  <TabsTrigger value="list" className="gap-1.5">
                    <ListFilter className="h-3.5 w-3.5" aria-hidden="true" />
                    Accessible List
                  </TabsTrigger>
                </TabsList>
                <TabsContent value="map">
                  <div className="flex h-72 flex-col items-center justify-center rounded-md border bg-slate-100 p-4 text-center">
                    <MapIcon className="h-8 w-8 text-primary" aria-hidden="true" />
                    <p className="mt-2 text-sm font-semibold">Interactive Incident Map Slot</p>
                    <p className="mt-1 max-w-xs text-xs text-muted-foreground">
                      Displays category/priority markers without exposing citizen contact info.
                    </p>
                  </div>
                </TabsContent>
                <TabsContent value="list">
                  <div className="space-y-2 rounded-md border p-3 text-xs">
                    {SAMPLE_QUEUE.map((row) => (
                      <div
                        key={row.reference}
                        className="flex items-center justify-between border-b pb-2 last:border-b-0 last:pb-0"
                      >
                        <div>
                          <p className="font-mono font-semibold">{row.reference}</p>
                          <p className="text-muted-foreground">{row.area}</p>
                        </div>
                        <PriorityBadge tier={row.tier} score={row.score} />
                      </div>
                    ))}
                  </div>
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>

          <Card className="min-w-0 2xl:col-span-7">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Priority Triage Queue</CardTitle>
                  <CardDescription>
                    Sorted by deterministic priority score descending (with admin override badges).
                  </CardDescription>
                </div>
                <Button variant="ghost" size="sm" disabled>
                  <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
                  <span>Sort</span>
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Reference</TableHead>
                    <TableHead>Issue &amp; Area</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Priority</TableHead>
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {SAMPLE_QUEUE.map((row) => (
                    <TableRow key={row.reference}>
                      <TableCell className="font-mono text-xs font-semibold">
                        {row.reference}
                        <div className="mt-0.5 font-sans font-normal text-muted-foreground">
                          {row.age}
                        </div>
                      </TableCell>
                      <TableCell>
                        <p className="font-medium text-foreground">{row.title}</p>
                        <p className="text-xs text-muted-foreground">
                          {row.category} · {row.area}
                        </p>
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={row.status} />
                      </TableCell>
                      <TableCell>
                        <PriorityBadge tier={row.tier} score={row.score} />
                      </TableCell>
                      <TableCell className="text-right">
                        <Button variant="outline" size="sm" asChild>
                          <Link to="/preview/incident-detail">Review</Link>
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </div>
      </div>
    </StaffShellLayout>
  );
}
