import {useCallback, useEffect, useState} from 'react';
import {Link, useNavigate, useParams} from 'react-router-dom';
import {ArrowLeft, Loader2, Pencil, Trash2} from 'lucide-react';
import {useApiConfig} from '../context/ApiConfigContext';
import {useToast} from '../context/ToastContext';
import {ApiError, getErrorMessage, isAbortError} from '../lib/apiClient';
import {
  formatHours,
  formatShortDate,
  formatTimestamp,
  isOverdue,
} from '../lib/format';
import {STATUS_LABELS, TASK_STATUSES} from '../types/task';
import type {Task, TaskStatus} from '../types/task';
import {ErrorState} from '../components/ErrorState';
import {LoadingSpinner} from '../components/LoadingSpinner';
import {PriorityText, StatusText} from '../components/StatusText';

export function TaskDetailPage() {
  const {id = ''} = useParams<{id: string}>();
  const navigate = useNavigate();
  const {client} = useApiConfig();
  const {showToast} = useToast();

  const [task, setTask] = useState<Task | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<{message: string; notFound: boolean} | null>(
    null,
  );
  const [updatingStatus, setUpdatingStatus] = useState<TaskStatus | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    setLoading(true);
    setError(null);
    setConfirmDelete(false);

    client
      .getTask(id, controller.signal)
      .then((result) => {
        if (!active) return;
        setTask(result);
        setLoading(false);
      })
      .catch((err) => {
        if (!active || isAbortError(err)) return;
        const notFound = err instanceof ApiError && err.status === 404;
        setError({message: getErrorMessage(err), notFound});
        setLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [client, id, reloadKey]);

  const handleStatusChange = useCallback(
    async (nextStatus: TaskStatus) => {
      if (!task || task.status === nextStatus || updatingStatus) return;
      setUpdatingStatus(nextStatus);
      try {
        const updated = await client.patchTask(task.id, {status: nextStatus});
        setTask(updated);
        showToast(`Status updated to ${STATUS_LABELS[nextStatus]}.`, 'success');
      } catch (err) {
        showToast(getErrorMessage(err), 'error');
      } finally {
        setUpdatingStatus(null);
      }
    },
    [client, task, updatingStatus, showToast],
  );

  const handleDelete = async () => {
    if (!task || deleting) return;
    setDeleting(true);
    try {
      await client.deleteTask(task.id);
      showToast(`Deleted task ${task.id}.`, 'success');
      navigate('/', {replace: true});
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
      setDeleting(false);
    }
  };

  if (loading) {
    return <LoadingSpinner label="Loading task details…" />;
  }

  if (error || !task) {
    return (
      <div className="space-y-4">
        <Link
          to="/"
          className="inline-flex min-h-[38px] items-center gap-1.5 text-sm font-medium text-ink-secondary transition-colors hover:text-ink-primary focus-visible:outline-2 focus-visible:outline-accent rounded"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to tasks</span>
        </Link>
        <ErrorState
          title={error?.notFound ? 'Task not found' : 'Could not load task'}
          message={error?.message ?? 'This task could not be retrieved.'}
          onRetry={error?.notFound ? undefined : () => setReloadKey((k) => k + 1)}
          showSettingsLink={!error?.notFound}
          backTo={{label: 'Return to task list', to: '/'}}
        />
      </div>
    );
  }

  const overdue = isOverdue(task.dueDate, task.status);

  return (
    <div className="space-y-6">
      {/* Top Action Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/"
          className="inline-flex min-h-[38px] items-center gap-1.5 text-sm font-medium text-ink-secondary transition-colors hover:text-ink-primary focus-visible:outline-2 focus-visible:outline-accent rounded"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to tasks</span>
        </Link>

        <div className="flex items-center gap-2">
          <Link
            to={`/tasks/${encodeURIComponent(task.id)}/edit`}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-md border border-border-subtle bg-surface px-4 py-2 text-sm font-medium text-ink-primary transition-colors hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-accent whitespace-nowrap shrink-0"
          >
            <Pencil className="h-4 w-4 text-ink-muted" aria-hidden="true" />
            <span>Edit</span>
          </Link>
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-md border border-border-subtle bg-surface px-4 py-2 text-sm font-medium text-status-danger transition-colors hover:bg-red-50 focus-visible:outline-2 focus-visible:outline-status-danger whitespace-nowrap shrink-0"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            <span>Delete</span>
          </button>
        </div>
      </div>

      {/* Inline Delete Confirmation */}
      {confirmDelete && (
        <div
          role="alertdialog"
          aria-labelledby="delete-task-heading"
          className="flex flex-col gap-4 rounded-lg border border-red-200 bg-red-50/70 p-5 sm:flex-row sm:items-center sm:justify-between"
        >
          <div>
            <h2
              id="delete-task-heading"
              className="text-sm font-semibold text-status-danger"
            >
              Delete {task.id}?
            </h2>
            <p className="mt-1 text-sm text-ink-secondary">
              This removes the record permanently from the REST API store.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={deleting}
              onClick={() => setConfirmDelete(false)}
              className="inline-flex min-h-[40px] items-center rounded-md border border-border-subtle bg-surface px-4 py-2 text-sm font-medium text-ink-primary hover:bg-surface-muted disabled:opacity-60 whitespace-nowrap"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={deleting}
              onClick={handleDelete}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-md bg-status-danger px-4 py-2 text-sm font-medium text-white hover:bg-red-800 disabled:opacity-70 whitespace-nowrap"
            >
              {deleting && (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              )}
              <span>{deleting ? 'Deleting…' : 'Confirm delete'}</span>
            </button>
          </div>
        </div>
      )}

      {/* Detail Surface */}
      <article className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_300px] lg:items-start">
        <div className="rounded-lg border border-border-subtle bg-surface p-6 sm:p-8">
          <div className="flex flex-wrap items-center gap-2 text-xs text-ink-muted">
            <span className="font-mono font-medium tabular-nums">{task.id}</span>
            <span aria-hidden="true">·</span>
            <span>{task.category}</span>
            <span aria-hidden="true">·</span>
            <span>Created {formatTimestamp(task.createdAt)}</span>
          </div>

          <h1 className="mt-3 text-2xl font-bold tracking-tight text-ink-primary sm:text-[26px]">
            {task.title}
          </h1>

          <div className="mt-6 border-t border-border-subtle pt-6">
            <h2 className="text-sm font-semibold text-ink-primary">
              Description
            </h2>
            <p className="mt-3 max-w-[68ch] whitespace-pre-wrap text-[15px] leading-relaxed text-ink-secondary">
              {task.description}
            </p>
          </div>

          <div className="mt-8 border-t border-border-subtle pt-6">
            <h2 className="text-sm font-semibold text-ink-primary">
              Update status
            </h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {TASK_STATUSES.map((statusOption) => {
                const active = task.status === statusOption;
                const busy = updatingStatus === statusOption;
                return (
                  <button
                    key={statusOption}
                    type="button"
                    disabled={Boolean(updatingStatus)}
                    onClick={() => handleStatusChange(statusOption)}
                    className={`inline-flex min-h-[40px] items-center gap-2 rounded-md border px-3.5 py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-accent disabled:opacity-60 ${
                      active
                        ? 'border-accent bg-accent-soft text-accent'
                        : 'border-border-subtle bg-surface text-ink-secondary hover:bg-surface-muted hover:text-ink-primary'
                    }`}
                  >
                    {busy && (
                      <Loader2
                        className="h-3.5 w-3.5 animate-spin"
                        aria-hidden="true"
                      />
                    )}
                    <span>{STATUS_LABELS[statusOption]}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Metadata Column */}
        <aside className="rounded-lg border border-border-subtle bg-surface p-6">
          <h2 className="text-sm font-semibold text-ink-primary">Details</h2>
          <dl className="mt-4 divide-y divide-border-subtle text-sm">
            <div className="flex items-center justify-between gap-4 py-3 first:pt-0">
              <dt className="text-ink-muted">Status</dt>
              <dd>
                <StatusText status={task.status} />
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4 py-3">
              <dt className="text-ink-muted">Priority</dt>
              <dd>
                <PriorityText priority={task.priority} />
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4 py-3">
              <dt className="text-ink-muted">Category</dt>
              <dd className="font-medium text-ink-primary">{task.category}</dd>
            </div>
            <div className="flex items-center justify-between gap-4 py-3">
              <dt className="text-ink-muted">Assignee</dt>
              <dd className="font-medium text-ink-primary text-right">
                {task.assignee}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4 py-3">
              <dt className="text-ink-muted">Due date</dt>
              <dd
                className={`font-mono text-xs tabular-nums ${
                  overdue
                    ? 'font-medium text-status-danger'
                    : 'text-ink-primary'
                }`}
              >
                {formatShortDate(task.dueDate)}
                {overdue ? ' (overdue)' : ''}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4 py-3">
              <dt className="text-ink-muted">Estimate</dt>
              <dd className="font-mono text-xs text-ink-primary tabular-nums">
                {formatHours(task.estimatedHours)}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4 py-3 last:pb-0">
              <dt className="text-ink-muted">Updated</dt>
              <dd className="font-mono text-xs text-ink-secondary tabular-nums text-right">
                {formatTimestamp(task.updatedAt)}
              </dd>
            </div>
          </dl>
        </aside>
      </article>
    </div>
  );
}
