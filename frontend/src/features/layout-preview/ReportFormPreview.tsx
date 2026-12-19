import { AlertCircle, ImagePlus, MapPin, ShieldCheck } from 'lucide-react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { createIncident } from '@/services/incidentService';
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
  const { user } = useAuth();
  const navigate = useNavigate();
  const [category, setCategory] = useState<IncidentCategory>('pothole');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [longitude, setLongitude] = useState(String(frontendConfig.defaultMapCenter.lng));
  const [latitude, setLatitude] = useState(String(frontendConfig.defaultMapCenter.lat));
  const [addressSummary, setAddressSummary] = useState('');
  const [areaName, setAreaName] = useState('');
  const [confirmed, setConfirmed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [photoFiles, setPhotoFiles] = useState<File[]>([]);

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  const submit = async () => {
    setError(null);
    if (title.trim().length < 4 || description.trim().length < 10) {
      setError('Provide a 4-character title and at least 10 characters of description.');
      return;
    }
    if (!confirmed) {
      setError('Confirm the selected map pin before submitting.');
      return;
    }
    const lng = Number(longitude);
    const lat = Number(latitude);
    if (!Number.isFinite(lng) || !Number.isFinite(lat)) {
      setError('Enter valid longitude and latitude values.');
      return;
    }
    setSubmitting(true);
    try {
      const incident = await createIncident({
        title: title.trim(),
        description: description.trim(),
        category,
        location: {
          coordinates: [lng, lat],
          addressSummary: addressSummary.trim(),
          areaName: areaName.trim(),
          confirmedByCitizen: true,
        },
      });
      navigate(`/incidents/${incident.id}`, {
        replace: true,
        state: { referenceCode: incident.referenceCode },
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit the incident.');
    } finally {
      setSubmitting(false);
    }
  };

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
        {error ? (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" aria-hidden="true" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : null}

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
                    value={title}
                    onChange={(event) => setTitle(event.target.value)}
                    placeholder="Describe the issue briefly"
                  />
                </div>

                <div className="space-y-2">
                  <Label>Issue category</Label>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {CATEGORY_OPTIONS.map(([key, label]) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setCategory(key)}
                        className={`flex items-center justify-between rounded-md border px-3 py-2 text-sm ${
                          category === key
                            ? 'border-accent bg-teal-50/70 font-medium text-foreground'
                            : 'bg-surface text-muted-foreground'
                        }`}
                      >
                        <span>{label}</span>
                        {category === key ? <Badge variant="accent">Selected</Badge> : null}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="preview-desc">Description</Label>
                  <Textarea
                    id="preview-desc"
                    rows={4}
                    value={description}
                    onChange={(event) => setDescription(event.target.value)}
                    placeholder="Describe the issue, nearby landmarks and immediate impact"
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
                <label className="flex flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50 px-6 py-8 text-center">
                  <ImagePlus className="h-8 w-8 text-muted-foreground" aria-hidden="true" />
                  <p className="mt-2 text-sm font-medium text-foreground">
                    Add photo previews
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Files remain local previews until Cloudinary storage is configured.
                  </p>
                  <input
                    className="mt-3 max-w-full text-xs"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                    onChange={(event) =>
                      setPhotoFiles(Array.from(event.target.files ?? []).slice(0, 3))
                    }
                  />
                </label>
                {photoFiles.length > 0 ? (
                  <p className="text-xs text-muted-foreground">
                    {photoFiles.length} local preview{photoFiles.length === 1 ? '' : 's'} selected
                  </p>
                ) : null}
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
                    OpenStreetMap location picker
                  </p>
                  <iframe
                    title="OpenStreetMap incident location"
                    className="mt-3 h-32 w-full rounded border"
                    src={`https://www.openstreetmap.org/export/embed.html?bbox=${Number(longitude) - 0.02}%2C${Number(latitude) - 0.02}%2C${Number(longitude) + 0.02}%2C${Number(latitude) + 0.02}&layer=mapnik&marker=${latitude}%2C${longitude}`}
                  />
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="incident-longitude">Longitude</Label>
                    <Input
                      id="incident-longitude"
                      type="number"
                      step="0.000001"
                      value={longitude}
                      onChange={(event) => setLongitude(event.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="incident-latitude">Latitude</Label>
                    <Input
                      id="incident-latitude"
                      type="number"
                      step="0.000001"
                      value={latitude}
                      onChange={(event) => setLatitude(event.target.value)}
                    />
                  </div>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="incident-address">Address summary</Label>
                    <Input
                      id="incident-address"
                      value={addressSummary}
                      onChange={(event) => setAddressSummary(event.target.value)}
                      placeholder="Street or landmark"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="incident-area">Area / ward</Label>
                    <Input
                      id="incident-area"
                      value={areaName}
                      onChange={(event) => setAreaName(event.target.value)}
                      placeholder="Area or ward"
                    />
                  </div>
                </div>

                <label className="flex items-start gap-2.5 rounded-md border bg-slate-50 p-3 text-xs">
                  <input
                    type="checkbox"
                    checked={confirmed}
                    onChange={(event) => setConfirmed(event.target.checked)}
                    className="mt-0.5 h-4 w-4"
                  />
                  <div>
                    <p className="font-semibold text-foreground">Citizen Pin Confirmation</p>
                    <p className="mt-0.5 text-muted-foreground">
                      I confirm that this location is accurate to the best of my knowledge.
                    </p>
                  </div>
                </label>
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
                <Button className="w-full" onClick={submit} disabled={submitting}>
                  {submitting ? 'Submitting...' : 'Submit Incident Report'}
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
