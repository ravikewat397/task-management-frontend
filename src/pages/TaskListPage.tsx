import {useCallback, useEffect, useState} from 'react';
import {Link, useSearchParams} from 'react-router-dom';
import {
  ClipboardList,
  Plus,
  RefreshCw,
  Search,
  X,
} from 'lucide-react';
import {useApiConfig} from '../context/ApiConfigContext';
import {getErrorMessage, isAbortError} from '../lib/apiClient';
import {formatShortDate, isOverdue} from '../lib/format';
import {
  PRIORITY_LABELS,
  SORT_LABELS,
  STATUS_LABELS,
  TASK_CATEGORIES,
  TASK_PRIORITIES,
  TASK_SORTS,
  TASK_STATUSES,
} from '../types/task';
import type {
  TaskCategory,
  TaskListResponse,
  TaskPriority,
  TaskSort,
  TaskStatus,
} from '../types/task';
import {ErrorState} from '../components/ErrorState';
import {TaskTableSkeleton} from '../components/LoadingSpinner';
import {PriorityText, StatusText} from '../components/StatusText';

type StatusFilter = TaskStatus | 'all';
type PriorityFilter = TaskPriority | 'all';
type CategoryFilter = TaskCategory | 'all';

function parseStatus(raw: string | null): StatusFilter {
  if (raw && (TASK_STATUSES as readonly string[]).includes(raw)) {
    return raw as TaskStatus;
  }
  return 'all';
}

function parsePriority(raw: string | null): PriorityFilter {
  if (raw && (TASK_PRIORITIES as readonly string[]).includes(raw)) {
    return raw as TaskPriority;
  }
  return 'all';
}

function parseCategory(raw: string | null): CategoryFilter {
  if (raw && (TASK_CATEGORIES as readonly string[]).includes(raw)) {
    return raw as TaskCategory;
  }
  return 'all';
}

function parseSort(raw: string | null): TaskSort {
  if (raw && (TASK_SORTS as readonly string[]).includes(raw)) {
    return raw as TaskSort;
  }
  return 'updated_desc';
}

export function TaskListPage() {
  const {client, apiBaseUrl} = useApiConfig();
  const [searchParams, setSearchParams] = useSearchParams();

  const statusFilter = parseStatus(searchParams.get('status'));
  const priorityFilter = parsePriority(searchParams.get('priority'));
  const categoryFilter = parseCategory(searchParams.get('category'));
  const sortOrder = parseSort(searchParams.get('sort'));
  const queryText = searchParams.get('q') ?? '';

  const [searchDraft, setSearchDraft] = useState(queryText);
  const [data, setData] = useState<TaskListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    setSearchDraft(queryText);
  }, [queryText]);

  const updateParam = useCallback(
    (key: string, value: string, defaultValue: string) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (!value || value === defaultValue) {
            next.delete(key);
          } else {
            next.set(key, value);
          }
          return next;
        },
        {replace: true},
      );
    },
    [setSearchParams],
  );

  // Debounce search text into URL query parameter
  useEffect(() => {
    const trimmed = searchDraft.trim();
    if (trimmed === queryText.trim()) return;
    const timer = window.setTimeout(() => {
      updateParam('q', trimmed, '');
    }, 220);
    return () => window.clearTimeout(timer);
  }, [searchDraft, queryText, updateParam]);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    if (data === null) {
      setLoading(true);
    } else {
      setRefreshing(true);
    }
    setError(null);

    client
      .listTasks(
        {
          search: queryText,
          status: statusFilter,
          priority: priorityFilter,
          category: categoryFilter,
          sort: sortOrder,
        },
        controller.signal,
      )
      .then((response) => {
        if (!active) return;
        setData(response);
        setLoading(false);
        setRefreshing(false);
      })
      .catch((err) => {
        if (!active || isAbortError(err)) return;
        setError(getErrorMessage(err));
        setLoading(false);
        setRefreshing(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    client,
    apiBaseUrl,
    queryText,
    statusFilter,
    priorityFilter,
    categoryFilter,
    sortOrder,
    reloadKey,
  ]);

  const hasActiveFilters =
    Boolean(queryText.trim()) ||
    statusFilter !== 'all' ||
    priorityFilter !== 'all' ||
    categoryFilter !== 'all';

  const resetFilters = () => {
    setSearchDraft('');
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams();
        const sort = prev.get('sort');
        if (sort && sort !== 'updated_desc') next.set('sort', sort);
        return next;
      },
      {replace: true},
    );
  };

  const handleRetry = () => {
    setReloadKey((k) => k + 1);
  };

  const counts = data?.counts;
  const allTotal = data?.allTotal ?? 0;
  const tasks = data?.tasks ?? [];

  const statusTabs: Array<{value: StatusFilter; label: string; count?: number}> =
    [
      {value: 'all', label: 'All', count: counts ? allTotal : undefined},
      {
        value: 'open',
        label: STATUS_LABELS.open,
        count: counts?.open,
      },
      {
        value: 'in_progress',
        label: STATUS_LABELS.in_progress,
        count: counts?.in_progress,
      },
      {
        value: 'review',
        label: STATUS_LABELS.review,
        count: counts?.review,
      },
      {
        value: 'done',
        label: STATUS_LABELS.done,
        count: counts?.done,
      },
    ];

  return (
    <div className="space-y-6">
      {/* Page Heading */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink-primary sm:text-[28px]">
            Tasks
          </h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Track open issues, review deliverables, and manage records from your REST API.
          </p>
        </div>

        <button
          type="button"
          onClick={handleRetry}
          disabled={loading || refreshing}
          className="inline-flex min-h-[38px] self-start items-center gap-2 rounded-md border border-border-subtle bg-surface px-3.5 py-2 text-sm font-medium text-ink-secondary transition-colors hover:bg-surface-muted hover:text-ink-primary disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-accent sm:self-auto whitespace-nowrap shrink-0"
        >
          <RefreshCw
            className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
          <span>Refresh</span>
        </button>
      </div>

      {/* Status Segmented Tabs + Filters */}
      <section aria-label="Task filters" className="space-y-4">
        <div className="overflow-x-auto pb-1">
          <div
            role="tablist"
            aria-label="Filter by status"
            className="inline-flex min-w-max items-center gap-1 rounded-lg bg-surface-muted p-1"
          >
            {statusTabs.map((tab) => {
              const active = statusFilter === tab.value;
              return (
                <button
                  key={tab.value}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => updateParam('status', tab.value, 'all')}
                  className={`inline-flex min-h-[36px] items-center gap-2 rounded-md px-3 py-1.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-accent ${
                    active
                      ? 'bg-surface text-ink-primary shadow-sm'
                      : 'text-ink-secondary hover:text-ink-primary'
                  }`}
                >
                  <span>{tab.label}</span>
                  {typeof tab.count === 'number' && (
                    <span
                      className={`font-mono text-xs tabular-nums ${
                        active ? 'text-accent' : 'text-ink-muted'
                      }`}
                    >
                      {tab.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_160px_170px_190px]">
          <div className="relative sm:col-span-2 lg:col-span-1">
            <label htmlFor="task-search" className="sr-only">
              Search tasks
            </label>
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
              aria-hidden="true"
            />
            <input
              id="task-search"
              type="search"
              value={searchDraft}
              onChange={(e) => setSearchDraft(e.target.value)}
              placeholder="Search by ID, title, or assignee…"
              className="block h-[40px] w-full rounded-md border border-border-subtle bg-surface pl-9 pr-9 text-sm text-ink-primary placeholder:text-ink-muted transition-colors hover:border-border-strong focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
            />
            {searchDraft && (
              <button
                type="button"
                onClick={() => {
                  setSearchDraft('');
                  updateParam('q', '', '');
                }}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded text-ink-muted hover:bg-surface-muted hover:text-ink-primary"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>

          <div>
            <label htmlFor="filter-priority" className="sr-only">
              Priority filter
            </label>
            <select
              id="filter-priority"
              value={priorityFilter}
              onChange={(e) => updateParam('priority', e.target.value, 'all')}
              className="block h-[40px] w-full rounded-md border border-border-subtle bg-surface px-3 text-sm text-ink-primary transition-colors hover:border-border-strong focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
            >
              <option value="all">All priorities</option>
              {TASK_PRIORITIES.map((priority) => (
                <option key={priority} value={priority}>
                  {PRIORITY_LABELS[priority]}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filter-category" className="sr-only">
              Category filter
            </label>
            <select
              id="filter-category"
              value={categoryFilter}
              onChange={(e) => updateParam('category', e.target.value, 'all')}
              className="block h-[40px] w-full rounded-md border border-border-subtle bg-surface px-3 text-sm text-ink-primary transition-colors hover:border-border-strong focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
            >
              <option value="all">All categories</option>
              {TASK_CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="sort-tasks" className="sr-only">
              Sort order
            </label>
            <select
              id="sort-tasks"
              value={sortOrder}
              onChange={(e) =>
                updateParam('sort', e.target.value, 'updated_desc')
              }
              className="block h-[40px] w-full rounded-md border border-border-subtle bg-surface px-3 text-sm text-ink-primary transition-colors hover:border-border-strong focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
            >
              {TASK_SORTS.map((sort) => (
                <option key={sort} value={sort}>
                  {SORT_LABELS[sort]}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {/* Main Content States */}
      {loading ? (
        <TaskTableSkeleton rows={6} />
      ) : error ? (
        <ErrorState
          title="Could not load tasks"
          message={error}
          onRetry={handleRetry}
        />
      ) : tasks.length === 0 ? (
        <div className="rounded-lg border border-border-subtle bg-surface px-6 py-16 text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-surface-muted text-ink-muted">
            <ClipboardList className="h-5 w-5" aria-hidden="true" />
          </div>
          <h2 className="mt-4 text-base font-semibold text-ink-primary">
            {hasActiveFilters ? 'No matching tasks' : 'No tasks yet'}
          </h2>
          <p className="mx-auto mt-1.5 max-w-sm text-sm text-ink-secondary">
            {hasActiveFilters
              ? 'Try adjusting your search term or clearing the active filters.'
              : 'Create your first task to populate the workspace and verify your REST API connection.'}
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            {hasActiveFilters ? (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex min-h-[40px] items-center rounded-md border border-border-subtle bg-surface px-4 py-2 text-sm font-medium text-ink-primary transition-colors hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-accent whitespace-nowrap shrink-0"
              >
                Reset filters
              </button>
            ) : (
              <Link
                to="/tasks/new"
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md bg-accent px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-accent whitespace-nowrap shrink-0"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Create first task</span>
              </Link>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs text-ink-muted">
            <span className="tabular-nums">
              Showing {tasks.length} of {allTotal}{' '}
              {allTotal === 1 ? 'task' : 'tasks'}
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="font-medium text-accent transition-colors hover:text-accent-hover focus-visible:outline-2 focus-visible:outline-accent rounded"
              >
                Reset filters
              </button>
            )}
          </div>

          <div
            className={`rounded-lg border border-border-subtle bg-surface overflow-hidden transition-opacity duration-150 ${
              refreshing ? 'opacity-70' : 'opacity-100'
            }`}
          >
            {/* Desktop Table Header */}
            <div className="hidden md:grid md:grid-cols-[88px_1fr_130px_110px_140px_120px] items-center gap-4 border-b border-border-subtle bg-canvas/60 px-5 py-3 text-xs font-medium text-ink-muted">
              <span>ID</span>
              <span>Task</span>
              <span>Status</span>
              <span>Priority</span>
              <span>Assignee</span>
              <span className="text-right">Due date</span>
            </div>

            <ul className="divide-y divide-border-subtle">
              {tasks.map((task) => {
                const overdue = isOverdue(task.dueDate, task.status);
                return (
                  <li key={task.id}>
                    <Link
                      to={`/tasks/${encodeURIComponent(task.id)}`}
                      className="block px-5 py-4 transition-colors hover:bg-canvas/70 focus-visible:bg-accent-soft/60 focus-visible:outline-none md:grid md:grid-cols-[88px_1fr_130px_110px_140px_120px] md:items-center md:gap-4"
                    >
                      {/* Mobile Header Line */}
                      <div className="flex items-center justify-between gap-2 md:contents">
                        <span className="font-mono text-xs font-medium text-ink-muted tabular-nums">
                          {task.id}
                        </span>

                        <div className="md:hidden">
                          <StatusText status={task.status} />
                        </div>
                      </div>

                      {/* Title + Unboxed Metadata */}
                      <div className="mt-1.5 min-w-0 md:mt-0">
                        <p className="truncate text-sm font-medium text-ink-primary">
                          {task.title}
                        </p>
                        <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-ink-muted">
                          <span>{task.category}</span>
                          <span aria-hidden="true">·</span>
                          <span className="md:hidden">{task.assignee}</span>
                          <span className="md:hidden" aria-hidden="true">
                            ·
                          </span>
                          <span
                            className={`md:hidden tabular-nums ${
                              overdue ? 'font-medium text-status-danger' : ''
                            }`}
                          >
                            Due {formatShortDate(task.dueDate)}
                            {overdue ? ' (overdue)' : ''}
                          </span>
                          <span className="hidden md:inline truncate">
                            {task.description}
                          </span>
                        </div>
                      </div>

                      {/* Desktop Columns */}
                      <div className="hidden md:block">
                        <StatusText status={task.status} />
                      </div>
                      <div className="hidden md:block">
                        <PriorityText priority={task.priority} />
                      </div>
                      <div className="hidden truncate text-sm text-ink-secondary md:block">
                        {task.assignee}
                      </div>
                      <div className="hidden text-right font-mono text-xs tabular-nums md:block">
                        <span
                          className={
                            overdue
                              ? 'font-medium text-status-danger'
                              : 'text-ink-secondary'
                          }
                        >
                          {formatShortDate(task.dueDate)}
                        </span>
                        {overdue && (
                          <span className="block font-sans text-[11px] font-medium text-status-danger">
                            Overdue
                          </span>
                        )}
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
