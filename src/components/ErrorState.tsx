import {Link} from 'react-router-dom';
import {AlertCircle, RefreshCw, Settings} from 'lucide-react';
import {useApiConfig} from '../context/ApiConfigContext';

interface ErrorStateProps {
  title?: string;
  message: string;
  onRetry?: () => void;
  showSettingsLink?: boolean;
  backTo?: {label: string; to: string};
}

export function ErrorState({
  title = 'Unable to load data',
  message,
  onRetry,
  showSettingsLink = true,
  backTo,
}: ErrorStateProps) {
  const {apiBaseUrl} = useApiConfig();

  return (
    <div
      role="alert"
      className="rounded-lg border border-border-subtle bg-surface p-8 text-center"
    >
      <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-red-50 text-status-danger">
        <AlertCircle className="h-5 w-5" aria-hidden="true" />
      </div>
      <h2 className="mt-4 text-lg font-semibold text-ink-primary">{title}</h2>
      <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-ink-secondary">
        {message}
      </p>
      <p className="mt-3 font-mono text-xs text-ink-muted">
        Endpoint: {apiBaseUrl}
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-md bg-accent px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent whitespace-nowrap shrink-0"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            <span>Retry</span>
          </button>
        )}
        {showSettingsLink && (
          <Link
            to="/settings"
            className="inline-flex min-h-[40px] items-center gap-2 rounded-md border border-border-subtle bg-surface px-4 py-2 text-sm font-medium text-ink-primary transition-colors hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent whitespace-nowrap shrink-0"
          >
            <Settings className="h-4 w-4 text-ink-muted" aria-hidden="true" />
            <span>API Settings</span>
          </Link>
        )}
        {backTo && (
          <Link
            to={backTo.to}
            className="inline-flex min-h-[40px] items-center rounded-md border border-border-subtle bg-surface px-4 py-2 text-sm font-medium text-ink-primary transition-colors hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent whitespace-nowrap shrink-0"
          >
            {backTo.label}
          </Link>
        )}
      </div>
    </div>
  );
}
