import {useEffect, useState} from 'react';
import type {FormEvent} from 'react';
import {AlertCircle, CheckCircle2, Loader2, RotateCcw} from 'lucide-react';
import {useApiConfig} from '../context/ApiConfigContext';
import {useToast} from '../context/ToastContext';
import {
  createApiClient,
  getErrorMessage,
  normalizeApiBaseUrl,
} from '../lib/apiClient';
import {formatTimestamp} from '../lib/format';
import type {HealthResponse} from '../types/task';

interface TestResult {
  ok: boolean;
  message: string;
  health?: HealthResponse;
  url: string;
}

const ENDPOINTS = [
  {method: 'GET', path: '/health', purpose: 'Check API availability and task count'},
  {method: 'GET', path: '/tasks', purpose: 'List tasks with search, filters, and sort'},
  {method: 'GET', path: '/tasks/:id', purpose: 'Fetch a single task record'},
  {method: 'POST', path: '/tasks', purpose: 'Validate and create a new task'},
  {method: 'PUT', path: '/tasks/:id', purpose: 'Replace all editable fields of a task'},
  {method: 'PATCH', path: '/tasks/:id', purpose: 'Update individual fields such as status'},
  {method: 'DELETE', path: '/tasks/:id', purpose: 'Delete a task record'},
] as const;

export function SettingsPage() {
  const {
    apiBaseUrl,
    defaultApiBaseUrl,
    isCustomUrl,
    setApiBaseUrl,
    resetApiBaseUrl,
  } = useApiConfig();
  const {showToast} = useToast();

  const [urlInput, setUrlInput] = useState(apiBaseUrl);
  const [urlError, setUrlError] = useState<string | null>(null);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<TestResult | null>(null);

  useEffect(() => {
    setUrlInput(apiBaseUrl);
  }, [apiBaseUrl]);

  const runHealthCheck = async (targetUrl: string) => {
    setTesting(true);
    setTestResult(null);
    try {
      const tempClient = createApiClient(targetUrl);
      const health = await tempClient.checkHealth();
      setTestResult({
        ok: true,
        url: targetUrl,
        health,
        message: 'Connected to REST API.',
      });
    } catch (err) {
      setTestResult({
        ok: false,
        url: targetUrl,
        message: getErrorMessage(err),
      });
    } finally {
      setTesting(false);
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setUrlError(null);
    let normalized: string;
    try {
      normalized = normalizeApiBaseUrl(urlInput);
    } catch (err) {
      setUrlError(err instanceof Error ? err.message : 'Invalid API URL.');
      return;
    }

    setApiBaseUrl(normalized);
    showToast(`API endpoint set to ${normalized}.`, 'info');
    await runHealthCheck(normalized);
  };

  const handleReset = async () => {
    setUrlError(null);
    resetApiBaseUrl();
    setUrlInput(defaultApiBaseUrl);
    showToast('Restored default built-in REST API.', 'info');
    await runHealthCheck(defaultApiBaseUrl);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-ink-primary sm:text-[28px]">
          API settings
        </h1>
        <p className="mt-1 text-sm text-ink-secondary">
          Configure which REST API endpoint the frontend consumes or verify your backend connection.
        </p>
      </div>

      {/* Connection Form */}
      <form
        onSubmit={handleSubmit}
        noValidate
        className="rounded-lg border border-border-subtle bg-surface"
      >
        <div className="space-y-5 p-6 sm:p-8">
          <div>
            <label
              htmlFor="api-base-url"
              className="text-sm font-medium text-ink-primary"
            >
              Base URL
            </label>
            <p className="mt-1 text-xs text-ink-muted">
              Defaults to <span className="font-mono">{defaultApiBaseUrl}</span> (built-in Express server). Enter an external URL such as{' '}
              <span className="font-mono">http://localhost:4000/api</span> to point at your own backend.
            </p>
            <input
              id="api-base-url"
              type="text"
              value={urlInput}
              onChange={(e) => {
                setUrlInput(e.target.value);
                setUrlError(null);
              }}
              placeholder="/api or https://api.example.com"
              aria-invalid={Boolean(urlError)}
              aria-describedby={urlError ? 'api-url-error' : undefined}
              className={`mt-2 block h-[42px] w-full rounded-md border bg-surface px-3 font-mono text-sm text-ink-primary placeholder:font-sans placeholder:text-ink-muted transition-colors focus:outline-none focus:ring-2 focus:ring-accent/20 ${
                urlError
                  ? 'border-status-danger focus:border-status-danger'
                  : 'border-border-subtle hover:border-border-strong focus:border-accent'
              }`}
            />
            {urlError && (
              <p
                id="api-url-error"
                className="mt-1.5 text-xs font-medium text-status-danger"
              >
                {urlError}
              </p>
            )}
          </div>

          {testResult && (
            <div
              role="status"
              className={`flex items-start gap-3 rounded-md border px-4 py-3 text-sm ${
                testResult.ok
                  ? 'border-green-200 bg-green-50/70 text-status-done'
                  : 'border-red-200 bg-red-50/70 text-status-danger'
              }`}
            >
              {testResult.ok ? (
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 shrink-0"
                  aria-hidden="true"
                />
              ) : (
                <AlertCircle
                  className="mt-0.5 h-4 w-4 shrink-0"
                  aria-hidden="true"
                />
              )}
              <div className="min-w-0 space-y-1">
                <p className="font-medium">{testResult.message}</p>
                <p className="font-mono text-xs text-ink-secondary break-all">
                  {testResult.url}/health
                </p>
                {testResult.health && (
                  <p className="text-xs text-ink-secondary tabular-nums">
                    {testResult.health.taskCount} tasks reported · Checked{' '}
                    {formatTimestamp(testResult.health.timestamp)}
                  </p>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="flex flex-col-reverse gap-3 border-t border-border-subtle bg-canvas/50 px-6 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleReset}
              disabled={testing || (!isCustomUrl && urlInput === defaultApiBaseUrl)}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md border border-border-subtle bg-surface px-3.5 py-2 text-sm font-medium text-ink-secondary transition-colors hover:bg-surface-muted hover:text-ink-primary disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Use default</span>
            </button>
          </div>

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center">
            <button
              type="button"
              disabled={testing}
              onClick={() => {
                try {
                  const normalized = normalizeApiBaseUrl(urlInput);
                  setUrlError(null);
                  void runHealthCheck(normalized);
                } catch (err) {
                  setUrlError(
                    err instanceof Error ? err.message : 'Invalid API URL.',
                  );
                }
              }}
              className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-md border border-border-subtle bg-surface px-4 py-2 text-sm font-medium text-ink-primary transition-colors hover:bg-surface-muted disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              {testing && (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              )}
              <span>Test connection</span>
            </button>

            <button
              type="submit"
              disabled={testing}
              className="inline-flex min-h-[40px] items-center justify-center rounded-md bg-accent px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-accent-hover disabled:opacity-70 whitespace-nowrap shrink-0"
            >
              Save and test
            </button>
          </div>
        </div>
      </form>

      {/* Endpoint Reference */}
      <section className="rounded-lg border border-border-subtle bg-surface overflow-hidden">
        <div className="border-b border-border-subtle px-6 py-4">
          <h2 className="text-sm font-semibold text-ink-primary">
            Expected REST contract
          </h2>
          <p className="mt-0.5 text-xs text-ink-muted">
            Any compatible WA-2 backend implementing these routes can power Worklog.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-border-subtle bg-canvas/60 text-xs font-medium text-ink-muted">
                <th className="px-6 py-2.5 font-medium">Method</th>
                <th className="px-6 py-2.5 font-medium">Path</th>
                <th className="px-6 py-2.5 font-medium">Description</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle">
              {ENDPOINTS.map((ep) => (
                <tr key={`${ep.method}-${ep.path}`}>
                  <td className="px-6 py-3 font-mono text-xs font-medium text-ink-primary whitespace-nowrap">
                    {ep.method}
                  </td>
                  <td className="px-6 py-3 font-mono text-xs text-ink-secondary whitespace-nowrap">
                    {ep.path}
                  </td>
                  <td className="px-6 py-3 text-sm text-ink-secondary">
                    {ep.purpose}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
