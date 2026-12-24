import {Link} from 'react-router-dom';

export function NotFoundPage() {
  return (
    <div className="rounded-lg border border-border-subtle bg-surface px-6 py-16 text-center">
      <p className="font-mono text-xs font-medium text-ink-muted">404</p>
      <h1 className="mt-2 text-2xl font-bold tracking-tight text-ink-primary">
        Page not found
      </h1>
      <p className="mx-auto mt-2 max-w-sm text-sm text-ink-secondary">
        The route you requested does not exist. Head back to the task list to continue.
      </p>
      <Link
        to="/"
        className="mt-6 inline-flex min-h-[40px] items-center rounded-md bg-accent px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-accent whitespace-nowrap"
      >
        Go to tasks
      </Link>
    </div>
  );
}
