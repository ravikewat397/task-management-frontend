import {Loader2} from 'lucide-react';

export function LoadingSpinner({label = 'Loading…'}: {label?: string}) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex flex-col items-center justify-center gap-3 py-16 text-ink-secondary"
    >
      <Loader2
        className="h-6 w-6 animate-spin text-accent"
        aria-hidden="true"
      />
      <span className="text-sm">{label}</span>
    </div>
  );
}

export function TaskTableSkeleton({rows = 5}: {rows?: number}) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading tasks"
      className="rounded-lg border border-border-subtle bg-surface overflow-hidden"
    >
      <div className="hidden md:grid md:grid-cols-[88px_1fr_130px_110px_140px_120px] items-center gap-4 border-b border-border-subtle bg-canvas/60 px-5 py-3 text-xs font-medium text-ink-muted">
        <span>ID</span>
        <span>Task</span>
        <span>Status</span>
        <span>Priority</span>
        <span>Assignee</span>
        <span className="text-right">Due date</span>
      </div>
      <div className="divide-y divide-border-subtle">
        {Array.from({length: rows}).map((_, idx) => (
          <div
            key={idx}
            className="grid grid-cols-1 gap-2 px-5 py-4 md:grid-cols-[88px_1fr_130px_110px_140px_120px] md:items-center md:gap-4"
          >
            <div className="h-4 w-14 animate-pulse rounded bg-surface-muted" />
            <div className="space-y-2">
              <div className="h-4 w-3/4 animate-pulse rounded bg-surface-muted" />
              <div className="h-3 w-1/3 animate-pulse rounded bg-surface-muted md:hidden" />
            </div>
            <div className="h-4 w-20 animate-pulse rounded bg-surface-muted" />
            <div className="hidden h-4 w-16 animate-pulse rounded bg-surface-muted md:block" />
            <div className="hidden h-4 w-24 animate-pulse rounded bg-surface-muted md:block" />
            <div className="hidden h-4 w-20 animate-pulse rounded bg-surface-muted md:ml-auto md:block" />
          </div>
        ))}
      </div>
    </div>
  );
}
