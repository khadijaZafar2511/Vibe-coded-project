import { ChevronDown, LogOut, Menu, X } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { BrandLogo } from '@/components/shared/BrandLogo';
import { RoleBadge } from '@/components/shared/RoleBadge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useAuth } from '@/hooks/useAuth';
import { frontendConfig } from '@/lib/config';
import { cn } from '@/lib/utils';

export interface PublicLayoutProps {
  children: ReactNode;
}

export function PublicLayout({ children }: PublicLayoutProps) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const portalPath =
    user?.role === 'admin' ? '/admin' : user?.role === 'officer' ? '/officer' : '/citizen';

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    cn(
      'rounded-md px-3 py-2 text-sm font-medium transition-colors',
      isActive
        ? 'bg-secondary text-primary font-semibold'
        : 'text-muted-foreground hover:bg-secondary/60 hover:text-foreground',
    );

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:text-primary-foreground"
      >
        Skip to content
      </a>

      <header className="sticky top-0 z-40 border-b bg-surface/95 backdrop-blur-sm">
        <div className="container flex h-16 items-center justify-between gap-4">
          <Link to="/" className="focus-visible:rounded-md">
            <BrandLogo showTagline />
          </Link>

          <nav aria-label="Primary navigation" className="hidden items-center gap-1 md:flex">
            <NavLink to="/" end className={navLinkClass}>
              Overview
            </NavLink>
            <NavLink to="/preview/report-form" className={navLinkClass}>
              Report Layout
            </NavLink>
            <NavLink to="/preview/command-center" className={navLinkClass}>
              Command Center Layout
            </NavLink>
            <NavLink to="/preview/incident-detail" className={navLinkClass}>
              Review Layout
            </NavLink>
          </nav>

          <div className="hidden items-center gap-2.5 md:flex">
            {user ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="sm" className="gap-2">
                    <span className="max-w-[140px] truncate">{user.name}</span>
                    <ChevronDown className="h-3.5 w-3.5 opacity-60" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <div className="px-2.5 py-2">
                    <p className="text-xs font-semibold text-foreground">{user.name}</p>
                    <p className="text-xs text-muted-foreground">{user.email}</p>
                    <div className="mt-1.5">
                      <RoleBadge role={user.role} />
                    </div>
                  </div>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild>
                    <Link to={portalPath}>Open workspace</Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => void handleLogout()}>
                    <LogOut className="h-4 w-4" />
                    <span>Sign out</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <>
                <Button variant="ghost" size="sm" asChild>
                  <Link to="/login">Sign in</Link>
                </Button>
                <Button variant="accent" size="sm" asChild>
                  <Link to="/register">Report an Issue</Link>
                </Button>
              </>
            )}
          </div>

          <Button
            variant="ghost"
            size="icon"
            className="md:hidden"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </Button>
        </div>

        {mobileMenuOpen ? (
          <div className="border-t bg-surface px-4 py-4 md:hidden">
            <nav className="flex flex-col gap-1" aria-label="Mobile navigation">
              <NavLink
                to="/"
                end
                className={navLinkClass}
                onClick={() => setMobileMenuOpen(false)}
              >
                Overview
              </NavLink>
              <NavLink
                to="/preview/report-form"
                className={navLinkClass}
                onClick={() => setMobileMenuOpen(false)}
              >
                Report Layout Preview
              </NavLink>
              <NavLink
                to="/preview/command-center"
                className={navLinkClass}
                onClick={() => setMobileMenuOpen(false)}
              >
                Command Center Layout Preview
              </NavLink>
              <NavLink
                to="/preview/incident-detail"
                className={navLinkClass}
                onClick={() => setMobileMenuOpen(false)}
              >
                Incident Review Layout Preview
              </NavLink>
            </nav>
            <div className="mt-4 flex flex-col gap-2 border-t pt-4">
              {user ? (
                <>
                  <Button variant="outline" asChild onClick={() => setMobileMenuOpen(false)}>
                    <Link to={portalPath}>Open Workspace</Link>
                  </Button>
                  <Button variant="ghost" onClick={() => void handleLogout()}>
                    Sign out
                  </Button>
                </>
              ) : (
                <>
                  <Button variant="outline" asChild onClick={() => setMobileMenuOpen(false)}>
                    <Link to="/login">Sign in</Link>
                  </Button>
                  <Button variant="accent" asChild onClick={() => setMobileMenuOpen(false)}>
                    <Link to="/register">Report an Issue</Link>
                  </Button>
                </>
              )}
            </div>
          </div>
        ) : null}
      </header>

      <main id="main-content" className="flex-1">
        {children}
      </main>

      <footer className="border-t bg-surface py-8 text-sm text-muted-foreground">
        <div className="container flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-semibold text-foreground">
              CivicPulse AI — The Intelligence Layer for Smarter Cities
            </p>
            <p className="mt-1 text-xs">
              Active region context: {frontendConfig.defaultCityName} (configurable) · Phase 1
              foundation
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-xs">
            <Link to="/login" className="hover:text-foreground">
              Staff &amp; Citizen Sign In
            </Link>
            <Link to="/register" className="hover:text-foreground">
              Citizen Registration
            </Link>
            <Link to="/preview/command-center" className="hover:text-foreground">
              Representative Layouts
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
