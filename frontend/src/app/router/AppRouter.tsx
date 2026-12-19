import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from '@/app/router/ProtectedRoute';
import { LoginPage } from '@/features/auth/pages/LoginPage';
import { RegisterPage } from '@/features/auth/pages/RegisterPage';
import { LandingPage } from '@/features/landing/pages/LandingPage';
import { CommandCenterPreview } from '@/features/layout-preview/CommandCenterPreview';
import { IncidentDetailPreview } from '@/features/layout-preview/IncidentDetailPreview';
import { ReportFormPreview } from '@/features/layout-preview/ReportFormPreview';
import { AdminPortalPage } from '@/features/portal/AdminPortalPage';
import { CitizenPortalPage } from '@/features/portal/CitizenPortalPage';
import { OfficerPortalPage } from '@/features/portal/OfficerPortalPage';
import { IncidentDetailPage } from '@/features/incidents/pages/IncidentDetailPage';

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route
          path="/report"
          element={
            <ProtectedRoute allowedRoles={['citizen']}>
              <ReportFormPreview />
            </ProtectedRoute>
          }
        />
        <Route
          path="/incidents/:id"
          element={
            <ProtectedRoute allowedRoles={['citizen', 'admin', 'officer']}>
              <IncidentDetailPage />
            </ProtectedRoute>
          }
        />

        {/* Phase 1 representative UI layouts for developer review */}
        <Route path="/preview/report-form" element={<ReportFormPreview />} />
        <Route path="/preview/command-center" element={<CommandCenterPreview />} />
        <Route path="/preview/incident-detail" element={<IncidentDetailPreview />} />

        {/* Role-protected workspace portals */}
        <Route
          path="/citizen"
          element={
            <ProtectedRoute allowedRoles={['citizen']}>
              <CitizenPortalPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <AdminPortalPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/officer"
          element={
            <ProtectedRoute allowedRoles={['officer']}>
              <OfficerPortalPage />
            </ProtectedRoute>
          }
        />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
