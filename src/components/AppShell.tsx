import {useEffect, useState} from 'react';
import type {ReactNode} from 'react';
import {Link, NavLink, useLocation, useMatch} from 'react-router-dom';
import {
  ChevronRight,
  ListTodo,
  Menu,
  Plus,
  Settings,
  X,
} from 'lucide-react';
import {useApiConfig} from '../context/ApiConfigContext';

interface BreadcrumbItem {
  label: string;
  to?: string;
}

function useBreadcrumbs(): BreadcrumbItem[] {
  const location = useLocation();
  const detailMatch = useMatch('/tasks/:id');
  const editMatch = useMatch('/tasks/:id/edit');

  if (location.pathname === '/tasks/new') {
    return [{label: 'Tasks', to: '/'}, {label: 'New task'}];
  }
  if (editMatch?.params.id) {
    return [
      {label: 'Tasks', to: '/'},
      {label: editMatch.params.id, to: `/tasks/${editMatch.params.id}`},
      {label: 'Edit'},
    ];
  }
  if (detailMatch?.params.id) {
    return [{label: 'Tasks', to: '/'}, {label: detailMatch.params.id}];
  }
  if (location.pathname === '/settings') {
    return [{label: 'API Settings'}];
  }
  return [{label: 'Tasks'}];
}

const NAV_ITEMS = [
  {to: '/', label: 'Tasks', icon: ListTodo, end: true},
  {to: '/tasks/new', label: 'New task', icon: Plus, end: true},
  {to: '/settings', label: 'API settings', icon: Settings, end: true},
] as const;

export function AppShell({children}: {children: ReactNode}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const breadcrumbs = useBreadcrumbs();
  const {apiBaseUrl} = useApiConfig();

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  const showPrimaryCta = location.pathname !== '/tasks/new';

  return (
    <div className="min-h-screen bg-canvas text-ink-primary lg:flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-[240px] lg:shrink-0 lg:flex-col lg:border-r lg:border-border-subtle lg:bg-surface lg:sticky lg:top-0 lg:h-screen">
        <div className="flex h-16 items-center px-6 border-b border-border-subtle">
          <Link
            to="/"
            className="font-display text-lg font-bold tracking-tight text-ink-primary whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent rounded"
          >
            Worklog
          </Link>
        </div>

        <nav aria-label="Primary" className="flex-1 space-y-1 p-3">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({isActive}) =>
                  `flex min-h-[40px] items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                    isActive
                      ? 'bg-accent-soft text-accent'
                      : 'text-ink-secondary hover:bg-surface-muted hover:text-ink-primary'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="border-t border-border-subtle p-4">
          <Link
            to="/settings"
            className="block rounded-md px-2 py-2 transition-colors hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-accent"
          >
            <span className="block text-xs font-medium text-ink-secondary">
              API endpoint
            </span>
            <span className="mt-0.5 block truncate font-mono text-xs text-ink-muted">
              {apiBaseUrl}
            </span>
          </Link>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
        >
          <div
            className="fixed inset-0 bg-ink-primary/30"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="fixed inset-y-0 left-0 flex w-64 max-w-[82vw] flex-col border-r border-border-subtle bg-surface shadow-lg">
            <div className="flex h-14 items-center justify-between border-b border-border-subtle px-4">
              <Link
                to="/"
                className="font-display text-lg font-bold tracking-tight text-ink-primary whitespace-nowrap shrink-0"
              >
                Worklog
              </Link>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close navigation menu"
                className="flex h-10 w-10 items-center justify-center rounded-md text-ink-secondary hover:bg-surface-muted hover:text-ink-primary focus-visible:outline-2 focus-visible:outline-accent"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <nav aria-label="Mobile primary" className="flex-1 space-y-1 p-3">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    className={({isActive}) =>
                      `flex min-h-[44px] items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                        isActive
                          ? 'bg-accent-soft text-accent'
                          : 'text-ink-secondary hover:bg-surface-muted hover:text-ink-primary'
                      }`
                    }
                  >
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>
            <div className="border-t border-border-subtle p-4">
              <span className="block text-xs font-medium text-ink-secondary">
                API endpoint
              </span>
              <span className="mt-0.5 block truncate font-mono text-xs text-ink-muted">
                {apiBaseUrl}
              </span>
            </div>
          </aside>
        </div>
      )}

      {/* Main column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-4 border-b border-border-subtle bg-surface px-4 sm:px-6 lg:h-16 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md text-ink-secondary transition-colors hover:bg-surface-muted hover:text-ink-primary focus-visible:outline-2 focus-visible:outline-accent lg:hidden"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>

            <Link
              to="/"
              className="font-display text-base font-bold tracking-tight text-ink-primary whitespace-nowrap shrink-0 lg:hidden"
            >
              Worklog
            </Link>

            <nav
              aria-label="Breadcrumb"
              className="hidden min-w-0 items-center gap-1.5 text-sm lg:flex"
            >
              {breadcrumbs.map((crumb, index) => {
                const isLast = index === breadcrumbs.length - 1;
                return (
                  <span
                    key={`${crumb.label}-${index}`}
                    className="flex min-w-0 items-center gap-1.5"
                  >
                    {index > 0 && (
                      <ChevronRight
                        className="h-4 w-4 shrink-0 text-ink-muted"
                        aria-hidden="true"
                      />
                    )}
                    {crumb.to && !isLast ? (
                      <Link
                        to={crumb.to}
                        className="truncate text-ink-secondary transition-colors hover:text-ink-primary focus-visible:outline-2 focus-visible:outline-accent rounded"
                      >
                        {crumb.label}
                      </Link>
                    ) : (
                      <span
                        aria-current={isLast ? 'page' : undefined}
                        className="truncate font-medium text-ink-primary font-mono text-[13px] lg:font-sans lg:text-sm"
                      >
                        {crumb.label}
                      </span>
                    )}
                  </span>
                );
              })}
            </nav>
          </div>

          {showPrimaryCta && (
            <Link
              to="/tasks/new"
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md bg-accent px-3.5 py-2 text-sm font-medium text-white transition-colors hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent whitespace-nowrap shrink-0"
            >
              <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>New task</span>
            </Link>
          )}
        </header>

        <main className="mx-auto w-full max-w-[1160px] flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
