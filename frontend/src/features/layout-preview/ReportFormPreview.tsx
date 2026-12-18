import { AlertCircle, CheckSquare, ImagePlus, MapPin, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PageHeader } from '@/components/layout/PageHeader';
import { PublicLayout } from '@/components/layout/PublicLayout';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { frontendConfig } from '@/lib/config';
import { INCIDENT_CATEGORY_LABELS, type IncidentCategory } from '@/types/incident';

const CATEGORY_OPTIONS = Object.entries(INCIDENT_CATEGORY_LABELS) as [IncidentCategory, string][];

export function ReportFormPreview() {
  return (
    <PublicLayout>
      <div className="container max-w-4xl space-y-6 overflow-x-hidden py-8">
        <Alert variant="info">
          <AlertCircle className="h-4 w-4" aria-hidden="true" />
          <AlertTitle>Phase 1 Representative Layout Preview</AlertTitle>
          <AlertDescription>
            This layout demonstrates the Citizen Report Form visual hierarchy and responsive
            structure for design approval. Photo upload, Leaflet map pin interaction, and report
            submission connect in Phase 2—no live submission is performed here.
          </AlertDescription>
        </Alert>

        <PageHeader
          title="Report a Civic Issue"
          description="Provide clear details, photo evidence, and confirm the map pin so city teams can review and prioritize accurately."
          badge={<Badge variant="outline">Citizen Experience</Badge>}
          actions={
            <Button variant="outline" size="sm" asChild>
              <Link to="/preview/command-center">Next: Command Center Layout →</Link>
            </Button>
          }
        />

        <div className="grid min-w-0 gap-6 lg:grid-cols-12">
          <div className="min-w-0 space-y-6 lg:col-span-7">
            {/* Section A: Issue Information */}
            <Card>
              <CardHeader>
                <CardTitle>A. Issue Information</CardTitle>
                <CardDescription>
                  Select the category that best fits the issue and describe what is happening.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="preview-title">Short summary title</Label>
                  <Input
                    id="preview-title"
                    readOnly
                    value="Deep pothole near pedestrian crossing on West 4th Ave"
                  />
                </div>

                <div className="space-y-2">
                  <Label>Issue category</Label>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {CATEGORY_OPTIONS.map(([key, label], index) => (
                      <div
                        key={key}
                        className={`flex items-center justify-between rounded-md border px-3 py-2 text-sm ${
                          index === 0
                            ? 'border-accent bg-teal-50/70 font-medium text-foreground'
                            : 'bg-surface text-muted-foreground'
                        }`}
                      >
                        <span>{label}</span>
                        {index === 0 ? <Badge variant="accent">Selected</Badge> : null}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="preview-desc">Description</Label>
                  <Textarea
                    id="preview-desc"
                    readOnly
                    rows={4}
                    value="Approximately 1 meter wide road cavity filled with standing water, forcing vehicles into the adjacent lane during peak traffic."
                  />
                  <p className="text-xs text-muted-foreground">
                    Include size, obstructions, or nearby landmarks. Avoid sharing personal phone
                    numbers.
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Section B: Photo Evidence */}
            <Card>
              <CardHeader>
                <CardTitle>B. Photo Evidence</CardTitle>
                <CardDescription>
                  Accepted formats: JPEG, PNG, WebP · Max 5 MB per photo · Up to 3 photos.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50 px-6 py-8 text-center">
                  <ImagePlus className="h-8 w-8 text-muted-foreground" aria-hidden="true" />
                  <p className="mt-2 text-sm font-medium text-foreground">
                    Cloudinary Upload Zone (Wired in Phase 2)
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Shows per-file validation, upload progress, and retry controls before submit.
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Section C & D: Location + Review/Submit */}
          <div className="min-w-0 space-y-6 lg:col-span-5">
            <Card>
              <CardHeader>
                <CardTitle>C. Map Location &amp; Confirmation</CardTitle>
                <CardDescription>
                  Configured region: {frontendConfig.defaultCityName}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex h-52 flex-col items-center justify-center rounded-md border bg-slate-100 p-4 text-center">
                  <MapPin className="h-7 w-7 text-accent" aria-hidden="true" />
                  <p className="mt-2 text-sm font-semibold text-foreground">
                    Leaflet + OpenStreetMap Picker Slot
                  </p>
                  <p className="mt-1 font-mono text-xs text-muted-foreground">
                    Default Center: {frontendConfig.defaultMapCenter.lat},{' '}
                    {frontendConfig.defaultMapCenter.lng} (Zoom {frontendConfig.defaultMapZoom})
                  </p>
                </div>

                <div className="flex items-start gap-2.5 rounded-md border bg-slate-50 p-3 text-xs">
                  <CheckSquare className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                  <div>
                    <p className="font-semibold text-foreground">Citizen Pin Confirmation</p>
                    <p className="mt-0.5 text-muted-foreground">
                      Photo metadata is never assumed to prove location; explicit pin confirmation is
                      required before submission.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>D. Review &amp; Submit</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-start gap-2 text-xs text-muted-foreground">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                  <span>
                    Upon backend confirmation in Phase 2, you will receive a reference number (e.g.,{' '}
                    <code className="font-mono font-semibold text-foreground">CP-2026-XXXXXX</code>
                    ) and a live status timeline.
                  </span>
                </div>
                <Button className="w-full" disabled>
                  Submit Incident Report (Available in Phase 2)
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
