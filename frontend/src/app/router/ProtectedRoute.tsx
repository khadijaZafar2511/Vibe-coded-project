import { ShieldAlert } from 'lucide-react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { LoadingState } from '@/components/shared/LoadingState';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/hooks/useAuth';
import type { UserRole } from '@/types/auth';
import { getDefaultRouteForRole } from './roleRoutes';

interface ProtectedRouteProps {
  allowedRoles?: UserRole[];
  children: JSX.Element;
}

export function ProtectedRoute({ allowedRoles, children }: ProtectedRouteProps) {
  const { user, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="container py-12">
        <LoadingState rows={4} />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return (
      <div className="container flex min-h-[60vh] items-center justify-center py-12">
        <Card className="max-w-md">
          <CardHeader>
            <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-rose-50 text-rose-700">
              <ShieldAlert className="h-5 w-5" aria-hidden="true" />
            </div>
            <CardTitle>Access restricted</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Your current role (<span className="font-medium text-foreground">{user.role}</span>)
              does not have permission to open this workspace.
            </p>
            <Button asChild>
              <Link to={getDefaultRouteForRole(user.role)}>Go to your workspace</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return children;
}
