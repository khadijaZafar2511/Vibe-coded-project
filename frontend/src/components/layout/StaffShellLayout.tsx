import {
  BarChart3,
  ClipboardList,
  FilePlus2,
  LayoutDashboard,
  LogOut,
  Menu,
  SearchCheck,
  X,
  type LucideIcon,
} from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { BrandLogo } from '@/components/shared/BrandLogo';
import { RoleBadge } from '@/components/shared/RoleBadge';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { frontendConfig } from '@/lib/config';
import { cn } from '@/lib/utils';
import type { UserRole } from '@/types/auth';

export interface ShellNavItem {
  label: string;
  to: string;
  icon: LucideIcon;
  badge?: string;
}

const ROLE_NAV_ITEMS: Record<UserRole, ShellNavItem[]> = {
  citizen: [
    { label: 'Citizen Home', to: '/citizen', icon: LayoutDashboard },
    { label: 'Report Layout (Preview)', to: '/preview/report-form', icon: FilePlus2 },
  ],
  admin: [
    { label: 'Command Center', to: '/admin', icon: LayoutDashboard },
    { label: 'Command Layout (Preview)', to: '/preview/command-center', icon: BarChart3 },
    { label: 'Review Layout (Preview)', to: '/preview/incident-detail', icon: SearchCheck },
  ],
  officer: [
    { label: 'Department Queue', to: '/officer', icon: ClipboardList },
    { label: 'Incident Detail (Preview)', to: '/preview/incident-detail', icon: SearchCheck },
  ],
};

interface StaffShellLayoutProps {
  children: ReactNode;
  previewRole?: UserRole;
  pageContextTitle?: string;
}

export function StaffShellLayout({
  children,
  previewRole,
  pageContextTitle,
}: StaffShellLayoutProps) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const effectiveRole: UserRole = user?.role ?? previewRole ?? 'admin';
  const navItems = ROLE_NAV_ITEMS[effectiveRole];

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-primary text-primary-foreground">
      <div className="flex h-16 items-center justify-between border-b border-white/10 px-4">
        <Link to="/" className="text-white">
          <div className="flex items-center gap-2.5">
            <BrandLogo className="[&_span]:text-white [&_span>span]:text-teal-300" />
          </div>
        </Link>
        <Button
          variant="ghost"
          size="icon"
          className="text-white hover:bg-white/10 lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close sidebar"
        >
          <X className="h-5 w-5" />
        </Button>
      </div>

      <div className="px-4 py-3 text-xs text-slate-300">
        <p className="uppercase tracking-wider text-slate-400">Operations Context</p>
        <p className="mt-1 font-medium text-white">{frontendConfig.defaultCityName}</p>
      </div>

      <nav className="flex-1 space-y-1 px-3 py-2" aria-label="Workspace navigation">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                cn(
                  'flex items-center justify-between rounded-md px-3 py-2.5 text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-teal-600 text-white'
                    : 'text-slate-200 hover:bg-white/10 hover:text-white',
                )
              }
            >
              <span className="flex items-center gap-2.5">
                <Icon className="h-4 w-4" aria-hidden="true" />
                <span>{item.label}</span>
              </span>
              {item.badge ? (
                <span className="rounded bg-white/15 px-1.5 py-0.5 text-[10px]">{item.badge}</span>
              ) : null}
            </NavLink>
          );
        })}
      </nav>

      <div className="border-t border-white/10 p-4 text-xs text-slate-300">
        {user ? (
          <div className="space-y-3">
            <div>
              <p className="font-semibold text-white">{user.name}</p>
              <p className="truncate text-slate-300">{user.email}</p>
            </div>
            <Button
              variant="secondary"
              size="sm"
              className="w-full justify-start gap-2"
              onClick={() => void handleLogout()}
            >
              <LogOut className="h-4 w-4" />
              <span>Sign out</span>
            </Button>
          </div>
        ) : (
          <div className="space-y-2">
            <p className="text-slate-300">Phase 1 layout preview mode</p>
            <Button variant="secondary" size="sm" className="w-full" asChild>
              <Link to="/login">Sign in</Link>
            </Button>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      {/* Desktop sidebar */}
      <aside className="hidden w-64 shrink-0 lg:block">{sidebarContent}</aside>

      {/* Mobile sidebar drawer */}
      {sidebarOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/50"
            onClick={() => setSidebarOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-72 max-w-[85vw]">{sidebarContent}</aside>
        </div>
      ) : null}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b bg-surface px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation sidebar"
            >
              <Menu className="h-5 w-5" />
            </Button>
            <span className="text-sm font-semibold text-foreground">
              {pageContextTitle ?? 'CivicPulse AI Workspace'}
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <RoleBadge role={effectiveRole} />
            <Button variant="outline" size="sm" asChild>
              <Link to="/">Public Site</Link>
            </Button>
          </div>
        </header>

        <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
