import type {
  HealthResponse,
  Task,
  TaskInput,
  TaskListQuery,
  TaskListResponse,
} from '../types/task';

export type ApiErrorKind = 'network' | 'timeout' | 'http' | 'invalid_response';

export class ApiError extends Error {
  readonly kind: ApiErrorKind;
  readonly status: number | null;
  readonly fields: Record<string, string>;

  constructor(
    message: string,
    options: {
      kind: ApiErrorKind;
      status?: number | null;
      fields?: Record<string, string>;
    },
  ) {
    super(message);
    this.name = 'ApiError';
    this.kind = options.kind;
    this.status = options.status ?? null;
    this.fields = options.fields ?? {};
  }
}

const REQUEST_TIMEOUT_MS = 10_000;

export function normalizeApiBaseUrl(raw: string): string {
  const trimmed = raw.trim().replace(/\/+$/, '');
  if (!trimmed) {
    throw new Error('API base URL cannot be empty.');
  }
  if (trimmed.startsWith('/')) {
    if (trimmed.startsWith('//')) {
      throw new Error('Protocol-relative URLs are not allowed.');
    }
    return trimmed;
  }
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new Error('Enter a relative path like /api or a full http(s) URL.');
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Only http://, https://, or relative /api paths are supported.');
  }
  return trimmed;
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  signal?: AbortSignal;
  timeoutMs?: number;
}

async function requestJson<T>(
  baseUrl: string,
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const {method = 'GET', body, signal, timeoutMs = REQUEST_TIMEOUT_MS} = options;
  const controller = new AbortController();
  let timedOut = false;

  const timer = window.setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  const onExternalAbort = () => controller.abort();
  if (signal) {
    if (signal.aborted) {
      window.clearTimeout(timer);
      throw new DOMException('Aborted', 'AbortError');
    }
    signal.addEventListener('abort', onExternalAbort, {once: true});
  }

  const url = `${baseUrl}${path}`;

  try {
    const response = await fetch(url, {
      method,
      headers:
        body !== undefined
          ? {'Content-Type': 'application/json', Accept: 'application/json'}
          : {Accept: 'application/json'},
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });

    if (response.status === 204) {
      return undefined as T;
    }

    const contentType = response.headers.get('content-type') ?? '';
    let payload: unknown = null;
    if (contentType.includes('application/json')) {
      payload = await response.json();
    } else {
      const text = await response.text();
      if (response.ok) {
        throw new ApiError(
          `Expected JSON from ${url} but received an unexpected response format.`,
          {kind: 'invalid_response', status: response.status},
        );
      }
      payload = text ? {error: text.slice(0, 200)} : null;
    }

    if (!response.ok) {
      const errObj =
        payload && typeof payload === 'object'
          ? (payload as {error?: unknown; message?: unknown; fields?: unknown})
          : null;
      const message =
        typeof errObj?.error === 'string'
          ? errObj.error
          : typeof errObj?.message === 'string'
            ? errObj.message
            : `Request failed with status ${response.status}.`;
      const fields =
        errObj?.fields &&
        typeof errObj.fields === 'object' &&
        !Array.isArray(errObj.fields)
          ? Object.fromEntries(
              Object.entries(errObj.fields).filter(
                (entry): entry is [string, string] => typeof entry[1] === 'string',
              ),
            )
          : {};
      throw new ApiError(message, {
        kind: 'http',
        status: response.status,
        fields,
      });
    }

    return payload as T;
  } catch (err) {
    if (err instanceof ApiError) {
      throw err;
    }
    if (err instanceof DOMException && err.name === 'AbortError') {
      if (timedOut) {
        throw new ApiError(
          'The API server took too long to respond. Verify the server is running and try again.',
          {kind: 'timeout'},
        );
      }
      throw err;
    }
    throw new ApiError(
      'Unable to reach the API server. Check that your backend is running or review the API URL in Settings.',
      {kind: 'network'},
    );
  } finally {
    window.clearTimeout(timer);
    if (signal) {
      signal.removeEventListener('abort', onExternalAbort);
    }
  }
}

export function createApiClient(baseUrl: string) {
  return {
    checkHealth(signal?: AbortSignal): Promise<HealthResponse> {
      return requestJson<HealthResponse>(baseUrl, '/health', {
        signal,
        timeoutMs: 6000,
      });
    },

    listTasks(
      query: TaskListQuery = {},
      signal?: AbortSignal,
    ): Promise<TaskListResponse> {
      const params = new URLSearchParams();
      if (query.search?.trim()) params.set('search', query.search.trim());
      if (query.status && query.status !== 'all') params.set('status', query.status);
      if (query.priority && query.priority !== 'all') {
        params.set('priority', query.priority);
      }
      if (query.category && query.category !== 'all') {
        params.set('category', query.category);
      }
      if (query.sort) params.set('sort', query.sort);
      const qs = params.toString();
      return requestJson<TaskListResponse>(
        baseUrl,
        qs ? `/tasks?${qs}` : '/tasks',
        {signal},
      );
    },

    getTask(id: string, signal?: AbortSignal): Promise<Task> {
      return requestJson<Task>(
        baseUrl,
        `/tasks/${encodeURIComponent(id)}`,
        {signal},
      );
    },

    createTask(input: TaskInput): Promise<Task> {
      return requestJson<Task>(baseUrl, '/tasks', {
        method: 'POST',
        body: input,
      });
    },

    updateTask(id: string, input: TaskInput): Promise<Task> {
      return requestJson<Task>(baseUrl, `/tasks/${encodeURIComponent(id)}`, {
        method: 'PUT',
        body: input,
      });
    },

    patchTask(id: string, partial: Partial<TaskInput>): Promise<Task> {
      return requestJson<Task>(baseUrl, `/tasks/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: partial,
      });
    },

    deleteTask(id: string): Promise<{deleted: boolean; id: string}> {
      return requestJson<{deleted: boolean; id: string}>(
        baseUrl,
        `/tasks/${encodeURIComponent(id)}`,
        {method: 'DELETE'},
      );
    },
  };
}

export function getErrorMessage(err: unknown): string {
  if (err instanceof ApiError) {
    return err.message;
  }
  if (err instanceof Error && err.message) {
    return err.message;
  }
  return 'An unexpected error occurred. Please try again.';
}

export function isAbortError(err: unknown): boolean {
  return err instanceof DOMException && err.name === 'AbortError';
}
